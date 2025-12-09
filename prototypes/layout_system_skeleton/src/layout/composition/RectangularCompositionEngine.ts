import { TextShaper } from "../core/TextShaper";
import { LineBreaker } from "../core/LineBreaker";
import { FlowRegion, FrameLayoutResult, ContentUnit } from "../types/layout";
import { Paragraph } from "../types/content";
import { PlacedLine, GlyphRun } from "../types/typography";
import { ResolvedFloat } from "../types/floats";
import { FloatExclusionManager } from "../features/floats/FloatExclusionManager";
import { doRectsIntersect } from "../features/floats/utils";
import { DiagnosticsReporter } from "../core/DiagnosticsReporter";

/**
 * RectangularCompositionEngine handles layout for standard rectangular flow regions.
 * It integrates text shaping, line breaking (with float exclusions), and manages content overflow.
 */
export class RectangularCompositionEngine {
  private ctx: CanvasRenderingContext2D;
  private shaper: TextShaper;
  private breaker: LineBreaker;
  private reporter: DiagnosticsReporter;

  constructor(ctx: CanvasRenderingContext2D, reporter: DiagnosticsReporter) {
    this.ctx = ctx;
    this.reporter = reporter;
    this.shaper = new TextShaper(ctx); // TextShaper doesn't currently use reporter
    this.breaker = new LineBreaker(ctx, reporter);
  }

  /**
   * Lays out content units into a single rectangular flow region,
   * considering float exclusions.
   */
  layout(
    contentUnits: ContentUnit[],
    frame: FlowRegion, // Explicitly FlowRegion for this engine
    resolvedFloatsForFrame: ResolvedFloat[], // Floats whose exclusion zones should affect THIS frame
  ): FrameLayoutResult {
    const placedLines: PlacedLine[] = [];
    let remainingUnitsForNextFrame: ContentUnit[] = [];
    let currentContentIndex = 0; // Tracks which content units have been processed
    let currentLineYOffset = 0; // Y offset relative to frame.geometry.y

    // 1. Initialize FloatExclusionManager for this frame with relevant floats
    const floatExclusionManager = new FloatExclusionManager(frame.geometry);
    floatExclusionManager.setFloats(resolvedFloatsForFrame);

    // 2. Iterate through content units (paragraphs for now)
    while (currentContentIndex < contentUnits.length) {
      const unit = contentUnits[currentContentIndex];

      if (unit.type === "paragraph") {
        const paragraph = unit as Paragraph;
        const glyphRuns = this.shaper.shape(paragraph.text, paragraph.style);

        if (glyphRuns.length === 0) {
          this.reporter.warn(
            `Skipping empty glyph runs for paragraph ${paragraph.id}.`,
            {
              module: "RectangularCompositionEngine",
              functionName: "layout",
              context: { paragraphId: paragraph.id },
            },
          );

          currentContentIndex++;
          continue; // Skip empty paragraphs
        }

        const currentLineHeight = paragraph.style.lineHeight;

        // Break paragraph using the LineBreaker, which queries the FloatExclusionManager
        const breakResult = this.breaker.breakParagraph(
          glyphRuns,
          (yOffset: number) =>
            floatExclusionManager.getAvailableWidth(frame.geometry.y + yOffset), // Pass absolute Y to manager
          frame.geometry.height - currentLineYOffset, // Remaining vertical space in the frame
          currentLineHeight, // Pass line height for internal calculations
          paragraph.id,
        );

        // Place lines in frame
        for (const line of breakResult.lines) {
          placedLines.push({
            ...line,
            y: currentLineYOffset + line.y, // Adjust line's Y to be relative to frame top
            paraId: paragraph.id,
          });
          currentLineYOffset += currentLineHeight;
        }

        if (breakResult.remainingRuns.length > 0) {
          // Current paragraph overflowed. Create a new content unit for the overflow.
          const overflowText = breakResult.remainingRuns
            .map((r) => r.text)
            .join(" ");
          remainingUnitsForNextFrame.push({
            ...paragraph,
            text: overflowText,
          });
          remainingUnitsForNextFrame.push(
            ...contentUnits.slice(currentContentIndex + 1),
          );
          // Frame is full or paragraph cannot fit anymore, stop processing content for this frame
          break;
        }
      }
      currentContentIndex++;
    }

    return {
      frameId: frame.id,
      placedLines: placedLines,
      overflow: remainingUnitsForNextFrame,
      placedFloats: [], // Floats are pre-resolved by Compiler/FloatPlacementEngine
    };
  }
}
