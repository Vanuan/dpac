import {
  Frame,
  FlowRegion,
  PolygonRegion,
  FrameLayoutResult,
  ContentUnit,
} from "../types/layout";
import { Paragraph } from "../types/content";
import { ResolvedFloat } from "../types/floats";
import { RectangularCompositionEngine } from "../composition/RectangularCompositionEngine";
import { PolygonCompositionEngine } from "../composition/PolygonCompositionEngine";
import { doRectsIntersect } from "../features/floats/utils";
import { DiagnosticsReporter } from "./DiagnosticsReporter";

/**
 * FlowEngine acts as a dispatcher, orchestrating text flow across multiple frames
 * and delegating the actual layout for each frame to specialized composition engines.
 */
export class FlowEngine {
  private ctx: CanvasRenderingContext2D;
  private rectangularEngine: RectangularCompositionEngine;
  private polygonEngine: PolygonCompositionEngine;
  private reporter: DiagnosticsReporter;

  constructor(ctx: CanvasRenderingContext2D, reporter: DiagnosticsReporter) {
    this.ctx = ctx;
    this.reporter = reporter;
    this.rectangularEngine = new RectangularCompositionEngine(ctx, reporter); // NEW: Pass reporter
    this.polygonEngine = new PolygonCompositionEngine(ctx, reporter); // NEW: Pass reporter
  }

  /**
   * Orchestrates threading text and placing floats across multiple frames on a page.
   * Dispatches layout for each frame to the appropriate composition engine.
   */
  threadFrames(
    contentUnits: ContentUnit[], // All content for the current page (from composer's cursor onward)
    frames: Frame[], // All frames on the page (flow-regions, static, etc.)
    resolvedFloatsOnPage: ResolvedFloat[], // All floats for this page, with their resolved positions
  ): { frameResults: FrameLayoutResult[]; unresolvedFloats: ResolvedFloat[] } {
    const frameResults: FrameLayoutResult[] = [];
    let remainingUnits = [...contentUnits];
    let unresolvedFloatsAccumulator: ResolvedFloat[] = [
      ...resolvedFloatsOnPage,
    ];

    // Filter for flow regions and sort by threading order (implicit by input order for now)
    const flowRegions = frames.filter(
      (f) => f.type === "flow-region" || f.type === "polygon-region",
    );

    for (let i = 0; i < flowRegions.length; i++) {
      const frame = flowRegions[i];

      // Filter floats to only include those relevant to the current frame for exclusion
      const floatsRelevantToFrame = resolvedFloatsOnPage.filter(
        (f) =>
          f.placedInFrameId === frame.id ||
          doRectsIntersect(f.exclusionZone, frame.geometry),
      );

      const frameLayoutResult = this.layoutIntoFrame(
        remainingUnits,
        frame,
        floatsRelevantToFrame,
      );
      frameResults.push(frameLayoutResult);
      remainingUnits = frameLayoutResult.overflow;

      // Update unresolved floats: mark floats as 'handled' if they were passed to a frame's layout.
      // This is a simplified approach; a more robust system would track which floats were
      // actually considered for exclusion and placement in each engine.
      unresolvedFloatsAccumulator = unresolvedFloatsAccumulator.filter(
        (f) => !floatsRelevantToFrame.some((pf) => pf.id === f.id),
      );

      if (remainingUnits.length === 0) {
        break; // All content placed
      }
    }

    return {
      frameResults,
      unresolvedFloats: unresolvedFloatsAccumulator,
    };
  }

  /**
   * Dispatches the layout of content into a single frame to the appropriate
   * composition engine based on the frame's type and configuration.
   */
  private layoutIntoFrame(
    contentUnits: ContentUnit[],
    frame: Frame, // Now accepts generic Frame
    resolvedFloatsForFrame: ResolvedFloat[],
  ): FrameLayoutResult {
    // Determine which composition engine to use
    let engine: RectangularCompositionEngine | PolygonCompositionEngine;

    // Dispatch logic based on frame type or explicit hint
    if (
      frame.compositionEngine === "polygon" ||
      frame.type === "polygon-region" ||
      frame.polygonGeometry
    ) {
      engine = this.polygonEngine;
      if (frame.type !== "polygon-region" || !frame.polygonGeometry) {
        this.reporter.warn(
          `Frame ${frame.id} configured for polygon engine but is not of type 'polygon-region' or missing 'polygonGeometry'. Attempting polygon layout.`,
          {
            module: "FlowEngine",
            functionName: "layoutIntoFrame",
            context: { frameId: frame.id },
          },
        );
      }
      return engine.layout(
        contentUnits,
        frame as PolygonRegion,
        resolvedFloatsForFrame,
      ); // Cast to PolygonRegion
    } else {
      // Default to rectangular for 'flow-region' or if no specific polygon config
      engine = this.rectangularEngine;
      if (frame.type !== "flow-region") {
        this.reporter.warn(
          `Frame ${frame.id} is of type '${frame.type}' but falling back to rectangular layout.`,
          {
            module: "FlowEngine",
            functionName: "layoutIntoFrame",
            context: { frameId: frame.id },
          },
        );
      }
      return engine.layout(
        contentUnits,
        frame as FlowRegion,
        resolvedFloatsForFrame,
      ); // Cast to FlowRegion
    }
  }
}
