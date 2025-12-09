import { Rect, Point } from "./geometry";
import { PlacedLine } from "./typography";
import { ResolvedFloat, Float } from "./floats";
import { ContentUnit } from "./content";
import { LayoutWarning, LayoutInfo, LayoutError } from "./errors";

export interface PolygonGeometry {
  vertices: Point[];
  shape: "polygon" | "circle" | "bezier"; // Future: 'circle' for circle, 'bezier' for Path2D
}

export type FrameType =
  | "flow-region"
  | "static-text"
  | "image-placeholder"
  | "polygon-region";
export type ThreadingBehavior = "overflow" | "discard";

export interface Frame {
  id: string;
  type: FrameType;
  geometry: Rect;
  threadingBehavior: ThreadingBehavior;
  // Reference to master page variant, if any

  // Composition engine hint
  compositionEngine?: "rectangular" | "polygon" | "auto"; // Defaults to 'auto' or 'rectangular' based on type

  // Polygon-specific geometry (optional, for PolygonRegion frames)
  polygonGeometry?: PolygonGeometry;
}

// Specific for text-flowing frames (now explicitly rectangular)
export interface FlowRegion extends Frame {
  type: "flow-region";
  compositionEngine?: "rectangular" | "auto"; // Only rectangular makes sense here
  // List of floats intended for this frame (anchored within its content)
  // These are the *initial* floats, before placement
  floats?: Float[];
}

export interface PolygonRegion extends Frame {
  type: "polygon-region";
  compositionEngine?: "polygon" | "auto"; // Only polygon makes sense here
  polygonGeometry: PolygonGeometry; // Required for PolygonRegion
  floats?: Float[]; // Floats can still interact with polygon regions
}

export interface FrameLayoutResult {
  frameId: string;
  placedLines: PlacedLine[];
  overflow: ContentUnit[]; // Content units that did not fit in this frame (and subsequent frames in its threading chain)
  // Resolved floats that were placed in this frame
  placedFloats: ResolvedFloat[]; // In this iteration, not directly populated by flow engine, but by compiler
}

export interface VariantKey {
  side: "left" | "right";
  columns?: number;
  section?: "normal" | "opener"; // Example for float demo, allows conditional float placement
  layoutType?: "standard" | "artistic"; // NEW: To switch between rectangular and polygon masters
  // Add more variant keys
}

export interface PageMasterSnapshot {
  name: string;
  // List of frames (flow regions, static text boxes, etc.)
  frames: Frame[];
  // Defines the order in which text flows between 'flow-region' frames
  threadingOrder: string[]; // Array of frame IDs
}

export interface Page {
  index: number; // 0-indexed page number
  masterName: string;
  variantKey: VariantKey;
  frames: Frame[]; // Resolved frame geometries for this page
  frameResults: FrameLayoutResult[]; // The actual layout results for each frame
  resolvedFloats: ResolvedFloat[]; // All floats resolved and placed on this page
  hasOverflow: boolean; // Indicates if content overflowed from this page to the next
}

export interface CompilerDiagnostics {
  warnings: LayoutWarning[];
  infos: LayoutInfo[];
  // Fatal LayoutErrors are typically re-thrown directly by the Compiler for the prototype,
  // so they are not collected in this array.
}

export interface CompilerResult {
  pages: Page[];
  diagnostics: CompilerDiagnostics;
}
