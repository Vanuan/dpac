import { TextShaper } from "../core/TextShaper";
import { PolygonRegion, FrameLayoutResult, ContentUnit } from "../types/layout";
import { Paragraph } from "../types/content";
import { PlacedLine, GlyphRun } from "../types/typography";
import { ResolvedFloat } from "../types/floats";
import { LineSegment, Point } from "../types/geometry";
import { getRectLineIntersections } from "../features/floats/utils"; // Only need this for float exclusion calculation
import { DiagnosticsReporter } from "../core/DiagnosticsReporter";

/**
 * PolygonCompositionEngine handles layout for custom polygonal text regions.
 * It will use ray-casting to determine available line segments for text flow.
 */
export class PolygonCompositionEngine {
  private ctx: CanvasRenderingContext2D;
  private shaper: TextShaper;
  private reporter: DiagnosticsReporter;

  constructor(ctx: CanvasRenderingContext2D, reporter: DiagnosticsReporter) {
    this.ctx = ctx;
    this.reporter = reporter;

    this.shaper = new TextShaper(ctx);
  }

  /**
   * Lays out content units into a single polygonal region.
   * This is a simplified stub implementation for Phase 1.
   */
  layout(
    contentUnits: ContentUnit[],
    frame: PolygonRegion, // Explicitly PolygonRegion for this engine
    resolvedFloatsForFrame: ResolvedFloat[], // Floats that might cause additional exclusions
  ): FrameLayoutResult {
    const placedLines: PlacedLine[] = [];
    let remainingUnitsForNextFrame: ContentUnit[] = [...contentUnits];

    if (!frame.polygonGeometry || frame.polygonGeometry.vertices.length < 3) {
      this.reporter.warn(
        `PolygonRegion ${frame.id} has invalid polygonGeometry (less than 3 vertices). Skipping layout.`,
        {
          module: "PolygonCompositionEngine",
          functionName: "layout",
          context: {
            frameId: frame.id,
            vertices: frame.polygonGeometry?.vertices.length,
          },
        },
      );
      return {
        frameId: frame.id,
        placedLines: [],
        overflow: remainingUnitsForNextFrame,
        placedFloats: [],
      };
    }

    // For simplicity, this initial implementation assumes flowing a single paragraph.
    // Full content threading within a polygon and across multiple paragraphs is more complex.
    const paragraph = contentUnits[0] as Paragraph; // Focus on the first paragraph for now
    if (!paragraph) {
      return {
        frameId: frame.id,
        placedLines: [],
        overflow: [],
        placedFloats: [],
      };
    }

    const glyphRuns = this.shaper.shape(paragraph.text, paragraph.style);
    const lineHeight = paragraph.style.lineHeight;

    let textRunsToPlace = [...glyphRuns];
    let runCursor = 0; // Tracks words consumed from textRunsToPlace

    // Determine the vertical bounds of the polygon within the frame's local Y-space
    const minPolygonLocalY =
      Math.min(...frame.polygonGeometry.vertices.map((p) => p.y)) -
      frame.geometry.y;
    const maxPolygonLocalY =
      Math.max(...frame.polygonGeometry.vertices.map((p) => p.y)) -
      frame.geometry.y;

    let currentLineLocalY = minPolygonLocalY; // Start drawing from the top of the polygon

    // Loop through lines until no more runs or no more vertical space in the frame
    while (
      runCursor < textRunsToPlace.place.length &&
      currentLineLocalY + lineHeight <= maxPolygonLocalY + lineHeight && // Check against polygon's max Y, allowing for one full line height
      currentLineLocalY + lineHeight <= frame.geometry.height // Also check against frame's height
    ) {
      // Calculate absolute Y for ray-casting (relative to page)
      const absoluteY = frame.geometry.y + currentLineLocalY;

      // Get segments from the polygon's shape for the current Y
      let segments = this.getLineSegmentsAtY(
        absoluteY,
        frame.polygonGeometry.vertices,
      );

      // --- Apply float exclusions to polygon segments (basic rectangular subtraction) ---
      for (const float of resolvedFloatsForFrame) {
        // Check if the current absolute Y overlaps with the float's vertical range
        if (
          absoluteY >= float.computedGeometry.y &&
          absoluteY < float.computedGeometry.y + float.computedGeometry.height
        ) {
          const floatExclusionSegments = getRectLineIntersections(
            float.exclusionZone,
            absoluteY,
          );

          let newSegments: LineSegment[] = [];
          for (const polySeg of segments) {
            let currentPolySegStart = polySeg.start; // Current start for the portion of the polygon segment being processed

            for (const floatSeg of floatExclusionSegments) {
              // If there's a part of the polygon segment before the float segment
              if (
                floatSeg.start > currentPolySegStart &&
                floatSeg.start < polySeg.end
              ) {
                newSegments.push({
                  start: currentPolySegStart,
                  end: floatSeg.start,
                });
              }
              // Advance currentPolySegStart past the float segment's end
              currentPolySegStart = Math.max(currentPolySegStart, floatSeg.end);
            }
            // If there's a remaining part of the polygon segment after all float segments
            if (currentPolySegStart < polySeg.end) {
              newSegments.push({
                start: currentPolySegStart,
                end: polySeg.end,
              });
            }
          }
          // Update segments, filter out empty ones, and sort
          segments = newSegments
            .filter((s) => s.end > s.start)
            .sort((a, b) => a.start - b.start);
        }
      }
      // -------------------------------------------------------------------

      if (segments.length === 0) {
        this.reporter.warn(
          `Polygon line breaking stalled: no horizontal segments found for polygon frame ${frame.id} at y-offset ${currentLineLocalY}. Advancing Y.`,
          {
            module: "PolygonCompositionEngine",
            functionName: "layout",
            context: { frameId: frame.id, currentLineLocalY },
          },
        );

        currentLineLocalY += lineHeight;
        continue;
      }

      let lineRuns: GlyphRun[] = [];
      let currentLineWidth = 0;
      let lineXStart = segments[0].start; // Initial X position for the first word on this line

      for (let sIdx = 0; sIdx < segments.length; sIdx++) {
        const seg = segments[sIdx];
        const segAvailableWidth = seg.end - seg.start;
        let segmentCurrentTextWidth = 0; // Width of text placed in current segment

        let tempRunCursor = runCursor; // Keep track of original runCursor for this segment

        while (tempRunCursor < textRunsToPlace.length) {
          const run = textRunsToPlace[tempRunCursor];
          // Calculate proposed width including space if it's not the first word in segment
          const proposedWidth =
            segmentCurrentTextWidth +
            (segmentRuns.length > 0 ? run.spaceWidth : 0) +
            run.width;

          if (proposedWidth > segAvailableWidth) {
            break; // Word doesn't fit in current segment
          }

          segmentRuns.push(run); // Store words for current segment temporarily
          segmentCurrentTextWidth = proposedWidth;
          tempRunCursor++;
        }

        if (segmentRuns.length > 0) {
          lineRuns.push(...segmentRuns);
          currentLineWidth += segmentCurrentTextWidth; // Total width for this line segment
          runCursor = tempRunCursor; // Update global runCursor
        } else if (
          sIdx === 0 &&
          runCursor === tempRunCursor &&
          textRunsToPlace.length > 0
        ) {
          // No runs placed in the first segment and still content remaining.
          this.reporter.warn(
            // NEW: Add warning for word too wide for segment
            `First word in polygon frame '${frame.id}' (text: "${textRunsToPlace[runCursor]?.text}") is too wide for the initial line segment at y-offset ${currentLineLocalY}.`,
            {
              module: "PolygonCompositionEngine",
              functionName: "layout",
              context: {
                frameId: frame.id,
                currentLineLocalY,
                word: textRunsToPlace[runCursor]?.text,
                segmentWidth: segAvailableWidth,
              },
            },
          );
          break; // Break out of segment loop, effectively making this line empty
        }
        if (runCursor === textRunsToPlace.length) break; // All text placed
      }

      if (lineRuns.length > 0) {
        placedLines.push({
          runs: lineRuns,
          width: currentLineWidth,
          y: currentLineLocalY, // Relative to frame.geometry.y
          xOffset: lineXStart - frame.geometry.x, // Adjust to be relative to frame's X, not page X
          paraId: paragraph.id,
        });
      } else if (runCursor < textRunsToPlace.length) {
        // If no runs could be placed on this line (e.g., due to floats blocking all segments),
        // and there's still content remaining, we must advance Y to avoid an infinite loop.
        this.reporter.warn(
          `Polygon line breaking stalled: no runs placed on current line, but content remains in frame ${frame.id}. Advancing Y to prevent infinite loop.`,
          {
            module: "PolygonCompositionEngine",
            functionName: "layout",
            context: { frameId: frame.id, currentLineLocalY },
          },
        );
      }
      currentLineLocalY += lineHeight;
    }

    remainingUnitsForNextFrame = [];
    if (runCursor < textRunsToPlace.length) {
      // If the current paragraph overflowed, add the remaining runs as a new content unit
      const overflowText = textRunsToPlace
        .slice(runCursor)
        .map((r) => r.text)
        .join(" ");
      remainingUnitsForNextFrame.push({ ...paragraph, text: overflowText });
    }
    // All subsequent content units (paragraphs) that were not processed by this engine
    // (because we only processed the first one in this simplified implementation)
    // should also be considered overflow.
    remainingUnitsForNextFrame.push(
      ...contentUnits.slice(currentContentIndex + 1),
    );

    return {
      frameId: frame.id,
      placedLines: placedLines,
      // The overflow should be the remaining part of the current paragraph AND all subsequent paragraphs
      overflow: remainingUnitsForNextFrame, // This variable now correctly holds all overflow
      placedFloats: [],
    };
  }

  /**
   * Ray-casts a horizontal line at a given absolute Y position through the polygon
   * vertices and returns the intersecting line segments.
   */
  private getLineSegmentsAtY(
    absoluteY: number,
    polygonVertices: Point[],
  ): LineSegment[] {
    let intersections: number[] = [];

    for (let i = 0; i < polygonVertices.length; i++) {
      const p1 = polygonVertices[i];
      const p2 = polygonVertices[(i + 1) % polygonVertices.length];

      // Check if the horizontal line at absoluteY intersects the segment (p1, p2)
      // The condition (absoluteY >= p1.y && absoluteY < p2.y) || (absoluteY >= p2.y && absoluteY < p1.y)
      // covers edges that cross the y-line, ensuring that horizontal segments or vertices on the line
      // are handled consistently.
      if (
        (absoluteY >= p1.y && absoluteY < p2.y) ||
        (absoluteY >= p2.y && absoluteY < p1.y)
      ) {
        // Calculate the x-coordinate of the intersection point using linear interpolation
        const t = (absoluteY - p1.y) / (p2.y - p1.y);
        const x = p1.x + t * (p2.x - p1.x);
        intersections.push(x);
      } else if (absoluteY === p1.y && absoluteY === p2.y) {
        // Handle horizontal segments
        intersections.push(p1.x, p2.x);
      } else if (
        absoluteY === p1.y &&
        ((absoluteY < p2.y && i > 0) ||
          (absoluteY <
            polygonVertices[
              (i - 1 + polygonVertices.length) % polygonVertices.length
            ].y &&
            i === 0))
      ) {
        // Handle vertices directly on the scanline, but only if they are a "peak" or "valley"
        // or a start of a horizontal segment to avoid double counting for each edge meeting at vertex.
        // This is a complex geometric edge case. For basic ray casting, often simplified.
        // A more robust solution might use winding numbers or a carefully designed parity check.
        // For now, rely on sorting and pairing.
      }
    }

    intersections.sort((a, b) => a - b);

    const segments: LineSegment[] = [];
    // Pair up intersections to form segments. Ensure segments have positive length.
    for (let i = 0; i < intersections.length; i += 2) {
      if (i + 1 < intersections.length) {
        const start = intersections[i];
        const end = intersections[i + 1];
        if (end > start) {
          // Ensure segment has positive width
          segments.push({ start, end });
        }
      }
    }
    return segments;
  }
}
