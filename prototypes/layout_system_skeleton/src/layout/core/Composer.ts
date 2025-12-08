import { Paragraph, ContentUnit, TextStyle } from "../types/content";

export class Composer {
  private paragraphs: Paragraph[];
  private cursor: number;

  constructor(rawContent: string) {
    this.paragraphs = this.prepare(rawContent);
    this.cursor = 0;
  }

  // Converts raw content into structured units
  private prepare(rawContent: string): Paragraph[] {
    const defaultStyle: TextStyle = {
      fontSize: 16,
      lineHeight: 22,
      font: "serif",
    };
    return rawContent
      .split("\n\n")
      .map((text, idx) => ({
        id: `para_${idx}`,
        text: text.trim(),
        style: defaultStyle,
      }))
      .filter((para) => para.text.length > 0);
  }

  peek(): ContentUnit | null {
    return this.cursor < this.paragraphs.length
      ? this.paragraphs[this.cursor]
      : null;
  }

  consume(): ContentUnit | null {
    return this.cursor < this.paragraphs.length
      ? this.paragraphs[this.cursor++]
      : null;
  }

  hasMore(): boolean {
    return this.cursor < this.paragraphs.length;
  }

  // NEW: Add back content (e.g., from overflow)
  prepend(units: ContentUnit[]): void {
    // For now, assume it's paragraphs. Real implementation would handle types
    this.paragraphs.splice(this.cursor, 0, ...(units as Paragraph[]));
  }

  // NEW: Get content from cursor position
  getContentFromCursor(): ContentUnit[] {
    return this.paragraphs.slice(this.cursor);
  }

  // NEW: Reset cursor to a specific point (e.g., after float placement changes content flow)
  setCursor(newCursor: number): void {
    this.cursor = Math.max(0, Math.min(newCursor, this.paragraphs.length));
  }
}
