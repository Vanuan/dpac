// Interfaces for Frames, Pages, LayoutResults

import { Rect, Point } from "./geometry";
import { PlacedLine } from "./typography";
import { ResolvedFloat, Float } from "./floats";
import { ContentUnit } from "./content";

export type FrameType = "flow-region" | "static-text" | "image-placeholder";
export type ThreadingBehavior = "overflow" | "discard";

export interface Frame {
  id: string;
  type: FrameType;
  geometry: Rect;
  threadingBehavior: ThreadingBehavior;
  // Reference to master page variant, if any
}

// Specific for text-flowing frames
export interface FlowRegion extends Frame {
  type: "flow-region";
  // List of floats intended for this frame (anchored within its content)
  // These are the *initial* floats, before placement
  floats?: Float[];
}

export interface FrameLayoutResult {
  frameId: string;
  placedLines: PlacedLine[];
  overflow: ContentUnit[]; // Content units that did not fit in this frame (and subsequent frames in its threading chain)
  // Resolved floats that were placed in this frame
  placedFloats: ResolvedFloat[];
}

export interface VariantKey {
  side: "left" | "right";
  columns?: number;
  section?: "normal" | "opener";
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
