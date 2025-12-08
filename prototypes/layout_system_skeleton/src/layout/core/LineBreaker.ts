/**
 * *   **Integration Point:** The `LineBreaker.breakParagraph` method will pass a function `getAvailableWidth(yOffset, lineCount)` to `knuthPlassAlgorithm`. This function will query `FloatExclusionManager` for the `LineSegment`s available at a specific vertical offset within the frame.
 *   **KP Adaptation:** The KP algorithm will need to iterate through possible line breaks, and for each potential line, query its effective `targetLength` (and stretch/shrink limits) from the `getAvailableWidth` function. This introduces variability in target line length, which KP can handle.

 */

import { GlyphRun, LineBreakResult, PlacedLine } from "../types/typography";
import { ExclusionSegment } from "../types/floats";
import { algorithm as knuthPlassAlgorithm } from "../features/knuth-plass/algorithm";
import { LineSegment } from "../types/geometry";

export class LineBreaker {
  private ctx: CanvasRenderingContext2D;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  // NEW: This will be the main entry point for Knuth-Plass
  // It takes a function to get available width, allowing dynamic widths for floats
  breakParagraph(
    glyphRuns: GlyphRun[],
    getAvailableWidth: (yOffset: number) => LineSegment[], // Returns segments for a given y
    maxHeight: number, // Max vertical space available in the frame
    paraId: string,
  ): LineBreakResult {
    if (glyphRuns.length === 0) {
      return { lines: [], remainingRuns: [] };
    }

    // Use Knuth-Plass algorithm (stub for now, will be detailed in features/knuth-plass)
    // For now, a simplified greedy approach for initial integration
    const lines: PlacedLine[] = [];
    let remainingRuns = [...glyphRuns];
    let currentY = 0;
    const lineHeight = glyphRuns[0].lineHeight; // Assumes consistent lineHeight within a paragraph

    while (remainingRuns.length > 0 && currentY + lineHeight <= maxHeight) {
      const lineSegments = getAvailableWidth(currentY);
      if (lineSegments.length === 0) {
        // No space at this Y, move to next line
        currentY += lineHeight;
        continue;
      }

      let lineRuns: GlyphRun[] = [];
      let currentLineWidth = 0;
      let runCursor = 0; // Tracks which runs from remainingRuns we are considering

      for (const seg of lineSegments) {
        const maxWidth = seg.end - seg.start;
        let segmentRuns: GlyphRun[] = [];
        let segmentWidth = 0;

        while (runCursor < remainingRuns.length) {
          const run = remainingRuns[runCursor];
          const testWidth =
            segmentWidth +
            (segmentRuns.length > 0 ? run.spaceWidth : 0) +
            run.width;

          if (testWidth > maxWidth && segmentRuns.length > 0) {
            break; // This segment is full
          }
          if (testWidth > maxWidth && segmentRuns.length === 0) {
            // Even the first word is too wide for this segment, skip segment or hyphenate (future)
            break;
          }

          segmentRuns.push(run);
          segmentWidth = testWidth; // Update width to include space
          runCursor++;
        }

        if (segmentRuns.length > 0) {
          lineRuns.push(...segmentRuns);
          currentLineWidth += segmentWidth;
        }
      }

      if (lineRuns.length > 0) {
        lines.push({
          runs: lineRuns,
          width: currentLineWidth,
          y: currentY,
          xOffset: 0, // Left-aligned for now
          paraId: paraId,
        });
        remainingRuns = remainingRuns.slice(runCursor); // Update remaining runs
      } else {
        // If no runs could be placed on this line (e.g., due to floats blocking all segments),
        // we might get stuck in an infinite loop if currentY doesn't advance.
        // This is a simplification; a real KP algorithm handles un-breakable cases.
        if (runCursor === 0) {
          // If no words were even considered for this Y, and still remaining
          // This indicates a block, advance Y to avoid infinite loop
        }
      }
      currentY += lineHeight;
    }

    return {
      lines: lines,
      remainingRuns: remainingRuns,
    };
  }
}
