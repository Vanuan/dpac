import { Composer } from "./Composer";
import { FlowEngine } from "./FlowEngine";
import { PageMaster } from "./PageMaster";
import { FloatPlacementEngine } from "../features/floats/FloatPlacementEngine";
import { Page, Frame, FrameLayoutResult, VariantKey } from "../types/layout";
import { ContentUnit, Paragraph } from "../types/content";
import { Float, ResolvedFloat } from "../types/floats";

export class Compiler {
  private ctx: CanvasRenderingContext2D;
  private flowEngine: FlowEngine;
  private pageMaster: PageMaster;
  private floatPlacementEngine: FloatPlacementEngine;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    this.flowEngine = new FlowEngine(ctx);
    this.pageMaster = new PageMaster();
    this.floatPlacementEngine = new FloatPlacementEngine();
  }

  layoutDocument(
    content: string,
    masterName: string,
    variantSelectors: (pageIndex: number) => VariantKey,
    canvasWidth: number,
    canvasHeight: number,
  ): Page[] {
    const composer = new Composer(content);
    const pages: Page[] = [];
    let pageIndex = 0;

    // Outer pagination loop
    while (composer.hasMore()) {
      const variant = variantSelectors(pageIndex);
      const master = this.pageMaster.getMaster(masterName);
      if (!master) {
        console.error(`Page master "${masterName}" not found.`);
        break;
      }

      const frames = master.getFrames(variant, canvasWidth, canvasHeight);
      const floatsOnPage = master.getFloats
        ? master.getFloats(variant, canvasWidth, canvasHeight)
        : [];

      // Get all remaining content units from the composer for potential layout on this page
      const contentUnitsForPage = composer.getContentFromCursor();

      // 1. Initial Float Placement (iterative process)
      // This is simplified: in a real system, float placement happens BEFORE text flow,
      // and text flow then informs float refinement, iterating until stable.
      const resolvedFloats = this.floatPlacementEngine.placeFloats(
        floatsOnPage,
        frames,
        contentUnitsForPage as Paragraph[],
      );

      // 2. Flow text into frames, considering resolved floats
      const { frameResults, unresolvedFloats: remainingFloats } =
        this.flowEngine.threadFrames(
          contentUnitsForPage,
          frames,
          resolvedFloats, // Pass resolved floats to the FlowEngine
        );

      // Check for overflow from the last frame
      const lastResult = frameResults[frameResults.length - 1];
      const hasOverflow = lastResult && lastResult.overflow.length > 0;

      // Update composer cursor based on what was actually placed
      let placedContentUnitCount = contentUnitsForPage.length;
      if (hasOverflow) {
        // If there's overflow, calculate how many units actually fit on this page
        // This is complex for mixed content. For paragraphs, it's roughly:
        const firstOverflowingUnit = lastResult.overflow[0];
        if (firstOverflowingUnit) {
          const firstOverflowingUnitIndex = contentUnitsForPage.findIndex(
            (u) => u.id === firstOverflowingUnit.id,
          );
          if (firstOverflowingUnitIndex !== -1) {
            placedContentUnitCount = firstOverflowingUnitIndex;
            // If a paragraph partially fit, its text needs to be split in composer's next peek,
            // or flowEngine already returns partial para as overflow.
            // Current flowEngine returns a *new* paragraph for overflow, so we can just update cursor.
          }
        }
      }
      composer.setCursor(
        composer.cursor + placedContentUnitCount - lastResult.overflow.length,
      );

      // Create page snapshot
      pages.push({
        index: pageIndex,
        masterName,
        variantKey: variant,
        frames,
        frameResults,
        resolvedFloats: resolvedFloats,
        hasOverflow,
      });

      // If content overflowed, the composer's cursor implicitly points to the next unplaced content.
      // If float placement caused content to reflow such that less content fit,
      // the composer's cursor would need to be reset to the start of the overflowed block.
      // This model simplifies by letting flowEngine return remaining units directly.

      pageIndex++;
    }

    return pages;
  }
}
