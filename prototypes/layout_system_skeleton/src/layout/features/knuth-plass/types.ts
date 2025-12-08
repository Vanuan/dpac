/**
 * Defines internal KP-specific data structures (`KnuthPlassNode`, `KnuthPlassActiveNode`).
 */
export interface KnuthPlassNode {
  type: "word" | "glue" | "penalty";
  width: number;
  penalty?: number;
  flagged?: boolean; // For hyphenation, etc.
  // Reference to original glyphRun index or similar
}

export interface KnuthPlassActiveNode {
  position: number; // Index in the list of original KP nodes
  line: number; // The line number this break starts
  totalBadness: number;
  demerits: number;
  breakPoint: number; // Index in the original content units
  // More fields for tracing back the optimal path
}
