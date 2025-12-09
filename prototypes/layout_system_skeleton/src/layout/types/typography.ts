// Interfaces for GlyphRun, TextStyle, LineBreakResult

import { Rect } from "./geometry";

export interface Glyph {
  char: string;
  width: number;
  xOffset: number; // relative to start of run
  yOffset: number;
  // More properties like unicode, cluster ID, font features applied, etc. for HarfBuzz
}

export interface GlyphRun {
  text: string; // Original word/segment text
  glyphs: Glyph[]; // Shaped glyphs (simple for now, just text and width)
  width: number; // Total width of the run
  spaceWidth: number; // Width of a single space
  font: string;
  fontSize: number;
  lineHeight: number; // Line height for the paragraph this run belongs to
  // Additional properties for complex scripts (e.g., direction, script)
}

export interface BreakPoint {
  index: number; // Index in the original words array where a break can occur
  penalty: number; // Knuth-Plass penalty for breaking here
}

export interface PlacedLine {
  runs: GlyphRun[]; // Glyphs placed on this line
  width: number; // Actual width of the content on the line
  y: number; // Y-position relative to frame top
  xOffset: number; // X-offset for placement (e.g., for justification, or first segment start)
  paraId: string; // ID of the paragraph this line belongs to
}

export interface LineBreakResult {
  lines: PlacedLine[];
  remainingRuns: GlyphRun[]; // Glyph runs that didn't fit (for next frame/page)
  // Potentially include penalty information or metrics from Knuth-Plass
}
