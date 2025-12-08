// Basic geometric types (Point, Rect, etc.)

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LineSegment {
  start: number; // x-coordinate
  end: number; // x-coordinate
}

// For non-rectangular floats
export type ShapePath = Point[]; // Simple polygon for now, could be Path2D later
