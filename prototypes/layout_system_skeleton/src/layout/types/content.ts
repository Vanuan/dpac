// Interfaces for Composer's content units

export interface TextStyle {
  font: string; // e.g., 'serif', 'sans-serif'
  fontSize: number; // in pixels
  lineHeight: number; // in pixels
  color?: string;
  // Add more styling properties as needed (e.g., fontWeight, letterSpacing)
}

export interface Paragraph {
  id: string;
  type: "paragraph"; // Added type property
  text: string;
  style: TextStyle;
  // Potentially add metadata for floats, e.g., 'floatAnchorId'
}

// Represents raw authored content after initial parsing by Composer
export type ContentUnit = Paragraph; // Extend with Float, Block, etc. later
