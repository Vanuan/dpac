import { Composer } from "./Composer";
import { FlowEngine } from "./FlowEngine";
import { PageMaster } from "./PageMaster";
import { FloatPlacementEngine } from "../features/floats/FloatPlacementEngine";
import { Page, Frame, FrameLayoutResult, VariantKey } from "../types/layout";
import { ContentUnit, Paragraph } from "../types/content";
import { Float, ResolvedFloat } from "../types/floats";
import { DiagnosticsReporter } from "./DiagnosticsReporter";
import { LayoutError, LayoutWarning } from "../types/errors";

const MAX_PAGES = 50; // Safeguard against infinite loops

export class Compiler {
  private ctx: CanvasRenderingContext2D;
  private flowEngine: FlowEngine;
  private pageMaster: PageMaster;
  private floatPlacementEngine: FloatPlacementEngine;
  private reporter: DiagnosticsReporter;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    this.reporter = new DiagnosticsReporter();
    this.flowEngine = new FlowEngine(ctx, this.reporter);
    this.pageMaster = new PageMaster();
    this.floatPlacementEngine = new FloatPlacementEngine(this.reporter);
  }

  layoutDocument(
    content: string,
    masterName: string,
    variantSelectors: (pageIndex: number) => VariantKey,
    canvasWidth: number,
    canvasHeight: number,
  ): Page[] {
    this.reporter.clear();
    const composer = new Composer(content, this.reporter);
    const pages: Page[] = [];
    let pageIndex = 0;
    try {
      // Outer pagination loop
      while (composer.hasMore()) {
        if (pageIndex >= MAX_PAGES) {
          throw new LayoutError( // NEW: Throw LayoutError for infinite loop
            `Exceeded MAX_PAGES (${MAX_PAGES}). Infinite layout loop detected or content too large to fit.`,
            {
              module: "Compiler",
              functionName: "layoutDocument",
              context: {
                contentPreview: content.substring(0, 100),
                maxPages: MAX_PAGES,
              },
            },
          );
        }

        const variant = variantSelectors(pageIndex);
        const master = this.pageMaster.getMaster(masterName);
        if (!master) {
          throw new LayoutError( // NEW: Throw LayoutError for missing master
            `Page master "${masterName}" not found.`,
            {
              module: "Compiler",
              functionName: "layoutDocument",
              context: { masterName },
            },
          );
        }

        const frames = master.getFrames(variant, canvasWidth, canvasHeight);
        const floatsOnPage = master.getFloats
          ? master.getFloats(variant, canvasWidth, canvasHeight)
          : [];
        if (frames.length === 0) {
          this.reporter.warn(
            `Page master "${masterName}" generated no frames for page ${pageIndex + 1}. Content will not be laid out.`,
            {
              module: "Compiler",
              functionName: "layoutDocument",
              context: { masterName, pageIndex },
            },
          );
          // If no frames, we must advance the cursor to avoid infinite loop by pretending content was consumed
          // or by stopping. For now, we'll consume all content and report it as "laid out to no frames".
          composer.setCursor(
            composer.getCursor() + composer.getContentFromCursor().length,
          );
          pageIndex++; // Increment page index to generate an empty page with the warning
          continue;
        }

        // Get all remaining content units from the composer for potential layout on this page
        // This is a snapshot of current remaining content
        const contentUnitsForPage = composer.getContentFromCursor();

        // 1. Initial Float Placement
        // This places floats onto the page (into frames), providing initial resolved positions.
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
            resolvedFloats, // Pass resolved floats to the FlowEngine for exclusion
          );

        // Find the result for the last frame in the threading order if available
        const lastThreadedFrameId =
          master.threadingOrder[master.threadingOrder.length - 1];
        const lastResult = frameResults.find(
          (fr) => fr.frameId === lastThreadedFrameId,
        );

        // Check for overflow from the last frame
        const hasOverflow = lastResult && lastResult.overflow.length > 0;

        // Determine how many of the *original* content units for this page were consumed.
        // This is complex because `overflow` might contain a partially consumed paragraph
        // and then all subsequent ones. For this prototype, `Composer` only deals with
        // full paragraphs. If `lastResult.overflow` contains the remaining part of the
        // first paragraph *and* subsequent ones, then the `Composer` cursor needs to reflect this.
        let unitsConsumedCount = 0;
        if (lastResult) {
          // How many units were passed to flowEngine for this page
          const initialUnitsCount = contentUnitsForPage.length;
          // How many units (or parts) were returned as overflow
          const overflowUnitsCount = lastResult.overflow.length;

          // If there's an overflow unit, it means that unit and all following were NOT fully consumed.
          // If `overflowUnitsCount` is 0, then all `initialUnitsCount` were consumed.
          // If `overflowUnitsCount` > 0, then `initialUnitsCount - overflowUnitsCount` were fully consumed.
          unitsConsumedCount = initialUnitsCount - overflowUnitsCount;

          if (unitsConsumedCount < 0) {
            this.reporter.warn(
              `Negative units consumed count detected. This suggests an issue in overflow tracking. Setting to 0 for this page.`,
              {
                module: "Compiler",
                functionName: "layoutDocument",
                context: {
                  pageIndex,
                  initialUnitsCount,
                  overflowUnitsCount,
                  lastResultOverflow: lastResult.overflow.map((u) => u.id),
                },
              },
            );
            unitsConsumedCount = 0;
          }
        }

        // Advance composer cursor based on fully consumed units
        composer.setCursor(composer.getCursor() + unitsConsumedCount);

        // If content units were passed to flowEngine, but zero lines were placed across all frames,
        // and content still remains, this could be an infinite loop if MAX_PAGES doesn't catch it.
        const totalLinesPlaced = frameResults.reduce(
          (sum, res) => sum + res.placedLines.length,
          0,
        );
        if (
          contentUnitsForPage.length > 0 &&
          totalLinesPlaced === 0 &&
          composer.hasMore()
        ) {
          this.reporter.warn(
            `Content was provided to layout (Page ${pageIndex + 1}), but no lines were placed and content remains. This might indicate an unlayoutable state.`,
            {
              module: "Compiler",
              functionName: "layoutDocument",
              context: {
                pageIndex,
                contentUnitsCount: contentUnitsForPage.length,
                remainingComposerCount: composer.getContentFromCursor().length,
              },
            },
          );
        }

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

        this.reporter.info(
          `Page ${pageIndex + 1} layout completed. Placed ${totalLinesPlaced} lines. Has Overflow: ${hasOverflow}.`,
          {
            module: "Compiler",
            functionName: "layoutDocument",
            context: {
              pageIndex,
              masterName,
              lines: totalLinesPlaced,
              overflow: hasOverflow,
            },
          },
        );

        // If there was overflow, the composer cursor is already advanced to the beginning of the overflow.
        // If no overflow, the cursor is at the end of the content.

        pageIndex++;
      }
    } catch (e) {
      if (e instanceof LayoutError) {
        // Log fatal error prominently
        console.error(
          `[DPAC Fatal Error][${e.module}${e.functionName ? `:${e.functionName}` : ""}] ${e.message}`,
          e.context,
          e.stack,
        );
        // For the prototype, we re-throw to halt the app and let the App.tsx catch it.
        // In a production system, you might catch, log, and return partial results + the error.
        throw e;
      } else {
        // Re-throw any other unexpected errors
        console.error("An unexpected error occurred during compilation:", e);
        throw e;
      }
    }

    return {
      pages: pages,
      diagnostics: {
        warnings: this.reporter.getWarnings(),
        infos: this.reporter.getInfos(),
        // LayoutErrors are re-thrown, so they won't be in this array unless we catch and collect them.
        // For this prototype, we re-throw.
      },
    };
  }
}
