import { Float, ResolvedFloat } from "../../types/floats";
import { Frame, FrameLayoutResult, FlowRegion } from "../../types/layout";
import { Paragraph } from "../../types/content";
import { Rect } from "../../types/geometry";
import { doRectsIntersect } from "./utils";
import { DiagnosticsReporter } from "../../core/DiagnosticsReporter";

export class FloatPlacementEngine {
  private reporter: DiagnosticsReporter;

  constructor(reporter: DiagnosticsReporter) {
    this.reporter = reporter;
  }

  // This is a simplified iterative placement. Real engines are complex.
  // It takes all floats for a page and attempts to place them within available frames,
  // returning resolved positions.
  placeFloats(
    allFloats: Float[],
    frames: Frame[],
    contentForPage: Paragraph[], // The content that will be laid out on this page
  ): ResolvedFloat[] {
    const resolvedFloats: ResolvedFloat[] = [];

    // Filter for flow regions
    const flowRegions = frames.filter(
      (f) => f.type === "flow-region",
    ) as FlowRegion[];

    if (flowRegions.length === 0) {
      this.reporter.warn(
        "No flow regions available for float placement on this page.",
        {
          module: "FloatPlacementEngine",
          functionName: "placeFloats",
          context: { frameCount: frames.length },
        },
      );
      return [];
    }

    // Sort floats by their anchor point to process them in content order
    // (This is a simplification, full system needs to handle complex stacking/clearing)
    const sortedFloats = [...allFloats].sort((a, b) => {
      const aIdx = contentForPage.findIndex((p) => p.id === a.anchorParaId);
      const bIdx = contentForPage.findIndex((p) => p.id === b.anchorParaId);
      return aIdx - bIdx;
    });

    for (const float of sortedFloats) {
      const anchorParaIndex = contentForPage.findIndex(
        (p) => p.id === float.anchorParaId,
      );
      if (anchorParaIndex === -1) {
        this.reporter.warn(
          `Float ${float.id} anchored to non-existent paragraph ${float.anchorParaId}. Skipping placement.`,
          {
            module: "FloatPlacementEngine",
            functionName: "placeFloats",
            context: { floatId: float.id, anchorParaId: float.anchorParaId },
          },
        );
        continue;
      }

      // Find the first flow region where the anchor paragraph is likely to appear.
      // This is a rough estimation. In a real system, the actual line-break
      // positions would determine the precise anchor Y.
      let targetFrame: FlowRegion | undefined = undefined;
      let estimatedYInFrame = 0; // Estimated Y relative to frame.geometry.y

      // Simple heuristic: Try to place in the first column for now
      targetFrame = flowRegions[0];

      if (!targetFrame) {
        this.reporter.warn(
          `No suitable flow region found for float ${float.id}. Skipping placement.`,
          {
            module: "FloatPlacementEngine",
            functionName: "placeFloats",
            context: { floatId: float.id },
          },
        );
        continue;
      }

      // Rough estimation of Y based on paragraph index within the entire content.
      // Assuming average line height of 22px for a crude estimate.
      estimatedYInFrame = anchorParaIndex * 22; // rough estimate, adjust later

      // Ensure estimated Y is within the frame bounds (for a more stable initial guess)
      estimatedYInFrame = Math.max(
        0,
        Math.min(
          estimatedYInFrame,
          targetFrame.geometry.height - float.originalGeometry.height,
        ),
      );

      // Calculate initial computed geometry based on float behavior
      let computedX = targetFrame.geometry.x;
      if (float.floatBehavior === "right") {
        computedX =
          targetFrame.geometry.x +
          targetFrame.geometry.width -
          float.originalGeometry.width;
      } else if (float.floatBehavior === "left") {
        computedX = targetFrame.geometry.x;
      }
      // For center or wrap, more complex logic is needed, for now stick to left/right.

      const computedGeometry: Rect = {
        x: computedX,
        y: targetFrame.geometry.y + estimatedYInFrame, // Absolute Y on page
        width: float.originalGeometry.width,
        height: float.originalGeometry.height,
      };

      // In a real system, you would now check for overlaps with other already placed floats
      // and adjust `computedGeometry.y` to avoid collisions (clearing behavior).
      // For this basic implementation, we just place it.

      resolvedFloats.push({
        ...float,
        computedGeometry: computedGeometry,
        exclusionZone: computedGeometry, // For now, exclusion zone is the same as geometry
        placedInFrameId: targetFrame.id, // Mark which frame it's 'primarily' associated with
        computedPageY: computedGeometry.y, // Absolute Y on page
      });
    }

    // In a real system, you would now re-layout text with these resolved floats,
    // then check if the float's anchor position moved, and iterate.
    // This is skipped for the MVP.

    return resolvedFloats;
  }
}
