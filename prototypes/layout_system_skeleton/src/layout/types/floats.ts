// Interfaces for Float, ResolvedFloat, ExclusionZone

import { Rect, ShapePath } from "./geometry";

export type FloatType = "figure" | "table" | "pull-quote";
export type FloatBehavior = "left" | "right" | "center" | "wrap";
export type ClearBehavior = "none" | "left" | "right" | "both";
export type ShapeType = "rectangle" | "circle" | "polygon";

export interface Float {
  id: string;
  type: FloatType;
  // Anchor to a specific paragraph ID for initial placement context
  // More advanced: anchor to a word index within a paragraph
  anchorParaId: string;
  originalGeometry: {
    // Defines initial size and shape relative to its placement intention
    width: number;
    height: number;
    shapeType?: ShapeType;
    shapePath?: ShapePath; // Vertices for polygon or control points for bezier
  };
  content: string; // Placeholder for actual content reference (e.g., ImageRef, HTML string)
  floatBehavior: FloatBehavior;
  clearBehavior: ClearBehavior;
}

export interface ResolvedFloat extends Float {
  // Computed actual position after layout iteration
  computedGeometry: Rect;
  // The actual exclusion zone (could be more complex than a simple rect for non-rect floats)
  exclusionZone: Rect; // Simplified for now, could be a list of LineSegments per y
  // The frame it was placed in (or primarily influences)
  placedInFrameId: string;
  // Y-position within the page (absolute)
  computedPageY: number;
}

// Defines a horizontal interval where text cannot flow
export interface ExclusionSegment {
  x: number;
  width: number;
}

export interface ExclusionMapEntry {
  y: number;
  segments: ExclusionSegment[];
}
