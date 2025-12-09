import { ResolvedFloat, ExclusionSegment } from "../../types/floats";
import { Rect, LineSegment } from "../../types/geometry";
import { getRectLineIntersections, doRectsIntersect } from "./utils"; // Import utility functions

export class FloatExclusionManager {
  private frameGeometry: Rect;
  private floats: ResolvedFloat[];

  constructor(frameGeometry: Rect) {
    this.frameGeometry = frameGeometry;
    this.floats = [];
  }

  setFloats(floats: ResolvedFloat[]): void {
    // Floats are already filtered for relevance to the frame by FlowEngine
    this.floats = floats;
  }

  // Returns available horizontal line segments within the frame for a given y-offset (absolute page Y)
  getAvailableWidth(absoluteY: number): LineSegment[] {
    let availableSegments: LineSegment[] = [
      {
        start: this.frameGeometry.x,
        end: this.frameGeometry.x + this.frameGeometry.width,
      },
    ];

    for (const float of this.floats) {
      // Check if the current y-offset overlaps with the float's vertical range
      if (
        absoluteY >= float.computedGeometry.y &&
        absoluteY < float.computedGeometry.y + float.computedGeometry.height
      ) {
        // Calculate intersection of the float's exclusion zone with the current horizontal line
        const floatLineSegments = getRectLineIntersections(
          float.exclusionZone,
          absoluteY,
        );

        let newSegments: LineSegment[] = [];
        for (const availSeg of availableSegments) {
          let currentAvailStart = availSeg.start;

          for (const floatSeg of floatLineSegments) {
            // Case 1: Float starts inside availSeg, ends outside or at end
            if (
              floatSeg.start > currentAvailStart &&
              floatSeg.start < availSeg.end
            ) {
              newSegments.push({
                start: currentAvailStart,
                end: floatSeg.start,
              });
            }
            // Update currentAvailStart to be after the float segment
            currentAvailStart = Math.max(currentAvailStart, floatSeg.end);
          }
          // Case 2: Remaining part of availSeg after all floatSegs
          if (currentAvailStart < availSeg.end) {
            newSegments.push({ start: currentAvailStart, end: availSeg.end });
          }
        }
        availableSegments = newSegments
          .filter((s) => s.end > s.start) // Remove empty segments
          .sort((a, b) => a.start - b.start);

        // Merge overlapping segments after subtraction - this step might be redundant if subtraction logic is perfect
        // But helpful for robustness if subtraction creates adjacent segments
        let mergedSegments: LineSegment[] = [];
        if (availableSegments.length > 0) {
          mergedSegments.push({ ...availableSegments[0] }); // Clone to avoid modifying original
          for (let i = 1; i < availableSegments.length; i++) {
            const lastMerged = mergedSegments[mergedSegments.length - 1];
            const current = availableSegments[i];
            if (current.start <= lastMerged.end) {
              lastMerged.end = Math.max(lastMerged.end, current.end);
            } else {
              mergedSegments.push({ ...current });
            }
          }
        }
        availableSegments = mergedSegments;
      }
    }

    // Ensure segments are within frame boundaries
    availableSegments = availableSegments
      .map((seg) => ({
        start: Math.max(seg.start, this.frameGeometry.x),
        end: Math.min(seg.end, this.frameGeometry.x + this.frameGeometry.width),
      }))
      .filter((s) => s.end > s.start);

    return availableSegments;
  }
}
