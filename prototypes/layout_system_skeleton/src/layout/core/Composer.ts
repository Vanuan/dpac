import { Paragraph, ContentUnit, TextStyle } from "../types/content";
import { DiagnosticsReporter } from "./DiagnosticsReporter";
import { LayoutWarning } from "../types/errors";

export class Composer {
  private paragraphs: Paragraph[];
  private cursor: number;
  private reporter: DiagnosticsReporter;

  constructor(rawContent: string, reporter: DiagnosticsReporter) {
    this.reporter = reporter;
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
    const paragraphs = rawContent
      .split("\n\n")
      .map((text, idx) => ({
        id: `para_${idx}`,
        type: "paragraph", // Add type for content unit distinction
        text: text.trim(),
        style: defaultStyle,
      }))
      .filter((para, idx) => {
        // NEW: Add filter logic for empty paragraphs
        if (para.text.length === 0) {
          this.reporter.warn(
            `Empty paragraph detected after splitting raw content. Skipping.`,
            {
              module: "Composer",
              functionName: "prepare",
              context: { originalIndex: idx },
            },
          );
          return false;
        }
        return true;
      });
    return paragraphs;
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

  // NEW: Add back content (e.g., from overflow) - Not currently used in Compiler,
  // as FlowEngine directly returns overflow units.
  prepend(units: ContentUnit[]): void {
    // For now, assume it's paragraphs. Real implementation would handle types
    this.paragraphs.splice(this.cursor, 0, ...(units as Paragraph[]));
  }

  // NEW: Get content from cursor position
  getContentFromCursor(): ContentUnit[] {
    return this.paragraphs.slice(this.cursor);
  }

  // NEW: Set cursor to a specific point (e.g., after float placement changes content flow)
  setCursor(newCursor: number): void {
    this.cursor = Math.max(0, Math.min(newCursor, this.paragraphs.length));
  }

  // NEW: Get current cursor position
  getCursor(): number {
    return this.cursor;
  }
}
