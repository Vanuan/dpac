import { Rect, LineSegment, Point } from "../../types/geometry";

// Utility function to get intersections of a rectangle with a horizontal line
export function getRectLineIntersections(rect: Rect, y: number): LineSegment[] {
  if (y < rect.y || y >= rect.y + rect.height) {
    // Use >= rect.y + rect.height to be inclusive of the top edge but exclusive of bottom
    return []; // No intersection
  }
  return [{ start: rect.x, end: rect.x + rect.width }];
}

// Check if two rectangles intersect
export function doRectsIntersect(rect1: Rect, rect2: Rect): boolean {
  return (
    rect1.x < rect2.x + rect2.width &&
    rect1.x + rect1.width > rect2.x &&
    rect1.y < rect2.y + rect2.height &&
    rect1.y + rect1.height > rect2.y
  );
}

// Function to calculate polygon-line intersection (more complex, not implemented yet)
export function getPolygonLineIntersections(
  polygon: Point[],
  y: number,
): LineSegment[] {
  // This would be similar to the custom_shape.html logic's getLineSegmentsAtY
  // Implement ray-casting for polygon intersections if non-rectangular floats are supported.
  return []; // Placeholder
}
