/**
 * *   **Integration Point:** The `LineBreaker.breakParagraph` method will pass a function `getAvailableWidth(yOffset, lineCount)` to `knuthPlassAlgorithm`. This function will query `FloatExclusionManager` for the `LineSegment`s available at a specific vertical offset within the frame.
 *   **KP Adaptation:** The KP algorithm will need to iterate through possible line breaks, and for each potential line, query its effective `targetLength` (and stretch/shrink limits) from the `getAvailableWidth` function. This introduces variability in target line length, which KP can handle.

 */

import { GlyphRun, LineBreakResult, PlacedLine } from "../types/typography";
import { ExclusionSegment } from "../types/floats";
import { algorithm as knuthPlassAlgorithm } from "../features/knuth-plass/algorithm";
import { LineSegment } from "../types/geometry";
import { DiagnosticsReporter } from "./DiagnosticsReporter";

export class LineBreaker {
  private ctx: CanvasRenderingContext2D;
  private reporter: DiagnosticsReporter;

  constructor(ctx: CanvasRenderingContext2D, reporter: DiagnosticsReporter) {
    this.ctx = ctx;
    this.reporter = reporter;
  }

  // This will be the main entry point for Knuth-Plass
  // It takes a function to get available width, allowing dynamic widths for floats
  breakParagraph(
    glyphRuns: GlyphRun[],
    getAvailableWidth: (yOffset: number) => LineSegment[], // Returns segments for a given y (absolute page Y)
    maxHeight: number, // Max vertical space available in the frame (relative to frame top)
    lineHeight: number, // Line height for the current paragraph
    paraId: string,
  ): LineBreakResult {
    if (glyphRuns.length === 0) {
      return { lines: [], remainingRuns: [] };
    }

    const lines: PlacedLine[] = [];
    let remainingRuns = [...glyphRuns];
    let currentFrameYOffset = 0; // Y-offset relative to the frame's top
    let runCursor = 0; // Tracks which runs from original glyphRuns have been consumed

    // Loop through lines until no more runs or no more vertical space
    while (
      runCursor < remainingRuns.length &&
      currentFrameYOffset + lineHeight <= maxHeight
    ) {
      const lineSegments = getAvailableWidth(currentFrameYOffset); // Get segments for current frame Y offset

      if (lineSegments.length === 0) {
        // If no horizontal space at this Y (e.g., completely blocked by a float),
        // advance Y to try the next line. This is a heuristic for avoiding infinite loops in blockages.
        this.reporter.warn(
          `Line cannot be laid out: no horizontal space available at y-offset ${currentFrameYOffset}. Advancing Y to prevent potential infinite loop.`,
          {
            module: "LineBreaker",
            functionName: "breakParagraph",
            context: { paraId, currentFrameYOffset },
          },
        );
        currentFrameYOffset += lineHeight;
        continue;
      }

      let lineRuns: GlyphRun[] = [];
      let currentLineWidth = 0;
      let currentXOffset = 0; // X-offset of the text relative to the frame's X

      // Iterate through available segments for the current line
      for (let sIdx = 0; sIdx < lineSegments.length; sIdx++) {
        const seg = lineSegments[sIdx];
        const segMaxWidth = seg.end - seg.start;
        let segmentCurrentWidth = 0;
        let segmentRuns: GlyphRun[] = [];
        let segmentStartRunCursor = runCursor; // Store start for this segment

        while (runCursor < remainingRuns.length) {
          const run = remainingRuns[runCursor];
          const proposedWidth =
            segmentCurrentWidth +
            (segmentRuns.length > 0 ? run.spaceWidth : 0) +
            run.width;

          if (proposedWidth > segMaxWidth) {
            // This run doesn't fit in the current segment.
            // If it's the first run in the segment and still too wide, it's an overflow.
            // If other runs already placed, commit current segment and move to next.
            break;
          }

          segmentRuns.push(run);
          segmentCurrentWidth = proposedWidth;
          runCursor++;
        }

        if (segmentRuns.length > 0) {
          lineRuns.push(...segmentRuns);
          currentLineWidth += segmentCurrentWidth;

          // For the first segment, determine the line's overall starting X offset relative to frame.
          // For subsequent segments, text continues after the previous segment's end.
          if (sIdx === 0) {
            currentXOffset = seg.start;
          }
          // The line width reflects the sum of words and spaces, but for X-offset
          // we need to consider the gaps between segments if any.
        } else if (
          sIdx === 0 &&
          runCursor === segmentStartRunCursor &&
          remainingRuns.length > 0
        ) {
          // No runs placed in the first segment and still content remaining.
          // This might mean the first word is too wide for the segment or an unusual gap.
          // A robust KP algorithm would handle this (e.g., hyphenation).
          // For greedy, it implies this line is blocked, so we move to next Y.
          this.reporter.warn(
            `First word in paragraph '${paraId}' (text: "${remainingRuns[runCursor]?.text}") is too wide for the initial available line segment at y-offset ${currentFrameYOffset}.`,
            {
              module: "LineBreaker",
              functionName: "breakParagraph",
              context: {
                paraId,
                currentFrameYOffset,
                word: remainingRuns[runCursor]?.text,
                segmentWidth: segMaxWidth,
              },
            },
          );

          break; // Break out of segment loop, effectively making this line empty
        }

        if (runCursor === remainingRuns.length) {
          // All remaining runs consumed for this paragraph
          break;
        }
      }

      if (lineRuns.length > 0) {
        // Calculate the actual x-offset for the line.
        // For simplicity, we're assuming the text starts at the 'start' of the first segment.
        // Justification would adjust `xOffset` and `width`.
        lines.push({
          runs: lineRuns,
          width: currentLineWidth, // The sum of runs' widths, not necessarily spanning whole segments
          y: currentFrameYOffset, // Relative to frame top
          xOffset: currentXOffset, // The absolute X of the line's start within the frame
          paraId: paraId,
        });
      } else if (runCursor < remainingRuns.length) {
        // If no runs could be placed on this line (e.g., due to floats blocking all segments),
        // and there's still content remaining, we must advance Y to avoid an infinite loop.
        this.reporter.warn(
          `Line breaking stalled: no runs placed on current line, but content remains. Advancing Y to prevent infinite loop.`,
          {
            module: "LineBreaker",
            functionName: "breakParagraph",
            context: { paraId, currentFrameYOffset },
          },
        );
      } else {
        // If no runs could be placed on this line (e.g., due to floats blocking all segments),
        // we must advance Y to avoid an infinite loop.
        // This is a simplification; a real KP algorithm handles un-breakable cases more gracefully.
      }
      currentFrameYOffset += lineHeight;
    }

    // `runCursor` now points to the first glyphRun that could not be placed in any line.
    return {
      lines: lines,
      remainingRuns: remainingRuns.slice(runCursor), // Slice from the point where we stopped
    };
  }
}
