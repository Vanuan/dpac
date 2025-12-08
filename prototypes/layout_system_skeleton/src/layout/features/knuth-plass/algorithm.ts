/*
Contains the main KP dynamic programming logic.
*/

import { GlyphRun, BreakPoint } from "../../types/typography";
import { penalties } from "./penalties";
import { KnuthPlassNode } from "./types";
import { LineSegment } from "../../types/geometry";

// This is a highly simplified stub. Full Knuth-Plass is a complex algorithm.
// It will take glyph runs, target line widths (potentially variable), and return optimal break points.
export function algorithm(
  glyphRuns: GlyphRun[],
  getAvailableWidth: (yOffset: number, lineCount: number) => LineSegment[], // Dynamic width function
  maxHeight: number,
  lineHeight: number,
  targetLineWidth?: number, // For fixed-width lines, if getAvailableWidth isn't needed
): { breakPoints: BreakPoint[]; remainingRuns: GlyphRun[] } {
  // Placeholder for Knuth-Plass logic
  // 1. Build a list of "nodes" representing words and glue/penalty points
  // 2. Iterate through possible break points, calculating "badness" for each line
  // 3. Find the path through the nodes that minimizes total badness across the paragraph
  // 4. Return the chosen break points

  // For now, return a basic greedy break. This will be replaced.
  let currentLineWidth = 0;
  let currentLineRuns: GlyphRun[] = [];
  const breakPoints: BreakPoint[] = [];
  let availableRuns = [...glyphRuns];

  let currentY = 0;
  let lineIdx = 0;

  while (availableRuns.length > 0 && currentY + lineHeight <= maxHeight) {
    const segments = getAvailableWidth(currentY, lineIdx); // Use provided width function
    if (segments.length === 0) {
      // No space on this Y
      currentY += lineHeight;
      lineIdx++;
      continue;
    }
    const maxWidth = segments[0].end - segments[0].start; // Just use first segment for simplicity

    let wordsOnThisLine = 0;
    for (let i = 0; i < availableRuns.length; i++) {
      const run = availableRuns[i];
      const testWidth =
        currentLineWidth +
        (wordsOnThisLine > 0 ? run.spaceWidth : 0) +
        run.width;
      if (testWidth > maxWidth && wordsOnThisLine > 0) {
        breakPoints.push({ index: i - 1, penalty: 0 }); // Break before this run
        currentLineWidth = 0;
        currentLineRuns = [];
        wordsOnThisLine = 0;
        break; // Move to next segment/line if greedy
      }
      currentLineWidth = testWidth;
      currentLineRuns.push(run);
      wordsOnThisLine++;
    }
    availableRuns = availableRuns.slice(wordsOnThisLine);
    currentY += lineHeight;
    lineIdx++;
  }

  return { breakPoints, remainingRuns: availableRuns };
}
