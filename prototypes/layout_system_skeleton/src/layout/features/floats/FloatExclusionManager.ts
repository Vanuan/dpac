import { ResolvedFloat, ExclusionSegment } from "../../types/floats";
import { Rect, LineSegment } from "../../types/geometry";
import { getRectLineIntersections } from "../utils/geometry"; // Will create this utility

export class FloatExclusionManager {
  private frameGeometry: Rect;
  private floats: ResolvedFloat[];

  constructor(frameGeometry: Rect) {
    this.frameGeometry = frameGeometry;
    this.floats = [];
  }

  setFloats(floats: ResolvedFloat[]): void {
    this.floats = floats.filter(
      (f) => f.placedInFrameId === "unknown_or_this_frame_id_later",
    ); // Refine filtering
  }

  // Returns available horizontal line segments within the frame for a given y-offset
  getAvailableWidth(yOffset: number): LineSegment[] {
    const frameY = this.frameGeometry.y + yOffset;
    let availableSegments: LineSegment[] = [
      {
        start: this.frameGeometry.x,
        end: this.frameGeometry.x + this.frameGeometry.width,
      },
    ];

    for (const float of this.floats) {
      // Check if the current y-offset overlaps with the float's vertical range
      if (
        frameY >= float.computedGeometry.y &&
        frameY < float.computedGeometry.y + float.computedGeometry.height
      ) {
        // Calculate intersection of the float's exclusion zone with the current horizontal line
        const floatLineSegments = getRectLineIntersections(
          float.exclusionZone,
          frameY,
        );

        let newSegments: LineSegment[] = [];
        for (const availSeg of availableSegments) {
          for (const floatSeg of floatLineSegments) {
            // Subtract the float segment from the available segment
            if (
              availSeg.start < floatSeg.start &&
              availSeg.end > floatSeg.start
            ) {
              newSegments.push({ start: availSeg.start, end: floatSeg.start });
            }
            if (availSeg.start < floatSeg.end && availSeg.end > floatSeg.end) {
              newSegments.push({ start: floatSeg.end, end: availSeg.end });
            }
            // If floatSeg completely covers availSeg, or is fully contained, it complicates things
            // For simplicity, this basic logic handles non-overlapping floats easily.
            // A robust solution would use a 'sweep-line' or interval tree approach.
          }
          // If no overlap with floatSegs, add the whole availSeg
          if (
            !floatLineSegments.some(
              (fSeg) => fSeg.start < availSeg.end && fSeg.end > availSeg.start,
            )
          ) {
            newSegments.push(availSeg);
          }
        }
        availableSegments = newSegments
          .filter((s) => s.end > s.start)
          .sort((a, b) => a.start - b.start);

        // Merge overlapping segments after subtraction
        let mergedSegments: LineSegment[] = [];
        if (availableSegments.length > 0) {
          mergedSegments.push(availableSegments[0]);
          for (let i = 1; i < availableSegments.length; i++) {
            const lastMerged = mergedSegments[mergedSegments.length - 1];
            const current = availableSegments[i];
            if (current.start <= lastMerged.end) {
              lastMerged.end = Math.max(lastMerged.end, current.end);
            } else {
              mergedSegments.push(current);
            }
          }
        }
        availableSegments = mergedSegments;
      }
    }

    return availableSegments;
  }
}
