import { Composer } from "./Composer";
import { TextShaper } from "./TextShaper";
import { LineBreaker } from "./LineBreaker";
import {
  Frame,
  FlowRegion,
  FrameLayoutResult,
  ContentUnit,
} from "../types/layout";
import { Paragraph } from "../types/content";
import { PlacedLine, GlyphRun } from "../types/typography";
import { ResolvedFloat, Float } from "../types/floats";
import { FloatExclusionManager } from "../features/floats/FloatExclusionManager";

export class FlowEngine {
  private ctx: CanvasRenderingContext2D;
  private shaper: TextShaper;
  private breaker: LineBreaker;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    this.shaper = new TextShaper(ctx);
    this.breaker = new LineBreaker(ctx);
  }

  // Orchestrates threading text and placing floats across multiple frames
  threadFrames(
    contentUnits: ContentUnit[], // All content for the current page
    frames: Frame[], // All frames on the page (flow-regions, static, etc.)
    pageFloats: Float[], // All floats defined for this page
  ): { frameResults: FrameLayoutResult[]; unresolvedFloats: Float[] } {
    const frameResults: FrameLayoutResult[] = [];
    let remainingUnits = [...contentUnits];
    let resolvedFloats: ResolvedFloat[] = []; // Floats that have found a place
    let unresolvedFloats = [...pageFloats]; // Floats yet to be placed

    // Filter for flow regions and sort by threading order (implicit by input order for now)
    const flowRegions = frames.filter(
      (f) => f.type === "flow-region",
    ) as FlowRegion[];

    for (let i = 0; i < flowRegions.length; i++) {
      const frame = flowRegions[i];
      const frameLayoutResult = this.layoutIntoFrame(
        remainingUnits,
        frame,
        unresolvedFloats, // Pass all unresolved floats to attempt placement
        resolvedFloats,
      );
      frameResults.push(frameLayoutResult);
      remainingUnits = frameLayoutResult.overflow;

      // Update resolved and unresolved floats based on this frame's placement attempts
      // (Simplified: in real, FloatPlacementEngine would return this)
      resolvedFloats = [...resolvedFloats, ...frameLayoutResult.placedFloats];
      unresolvedFloats = unresolvedFloats.filter(
        (f) => !frameLayoutResult.placedFloats.some((pf) => pf.id === f.id),
      );

      if (remainingUnits.length === 0) {
        break; // All content placed
      }
    }

    return { frameResults, unresolvedFloats };
  }

  // Lays out content into a single frame
  private layoutIntoFrame(
    contentUnits: ContentUnit[],
    frame: FlowRegion,
    unresolvedFloats: Float[],
    alreadyResolvedFloats: ResolvedFloat[],
  ): FrameLayoutResult {
    const placedLines: PlacedLine[] = [];
    const placedFloatsInFrame: ResolvedFloat[] = [];
    let remainingUnitsForNextFrame: ContentUnit[] = [];
    let currentContentIndex = 0; // Tracks which content units have been processed

    // 1. Initialize FloatExclusionManager for this frame
    const floatExclusionManager = new FloatExclusionManager(frame.geometry);
    // Combine already resolved floats and try to place relevant unresolved floats
    // (Actual float placement is iterative and complex, this is a simplified stub)
    const allFloatsForThisFrame: ResolvedFloat[] = [
      ...alreadyResolvedFloats /* ...newly_placed_floats_in_this_frame */,
    ];
    floatExclusionManager.setFloats(allFloatsForThisFrame);

    // 2. Iterate through content units (paragraphs for now)
    while (currentContentIndex < contentUnits.length) {
      const unit = contentUnits[currentContentIndex];

      if (unit.type === "paragraph") {
        // Check type guards later
        const paragraph = unit as Paragraph;
        const glyphRuns = this.shaper.shape(paragraph.text, paragraph.style);

        // Break paragraph using the LineBreaker, which queries the FloatExclusionManager
        const breakResult = this.breaker.breakParagraph(
          glyphRuns,
          (yOffset: number) => floatExclusionManager.getAvailableWidth(yOffset),
          frame.geometry.height -
            placedLines.length * paragraph.style.lineHeight, // Remaining frame height
          paragraph.id,
        );

        placedLines.push(...breakResult.lines);

        if (breakResult.remainingRuns.length > 0) {
          // Paragraph overflowed this frame. Create a new paragraph unit for overflow
          const overflowText = breakResult.remainingRuns
            .map((r) => r.text)
            .join(" ");
          remainingUnitsForNextFrame.push({ ...paragraph, text: overflowText });
          remainingUnitsForNextFrame.push(
            ...contentUnits.slice(currentContentIndex + 1),
          );
          break; // Frame is full or paragraph cannot fit
        }
      }
      currentContentIndex++;
    }

    return {
      frameId: frame.id,
      placedLines: placedLines,
      overflow: remainingUnitsForNextFrame,
      placedFloats: placedFloatsInFrame, // Need to implement actual float placement
    };
  }
}
