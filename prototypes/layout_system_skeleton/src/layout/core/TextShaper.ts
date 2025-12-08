import { GlyphRun, Glyph, TextStyle } from "../types/typography";

export class TextShaper {
  private ctx: CanvasRenderingContext2D;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  // Simulates shaping and measures words/glyph runs
  shape(text: string, style: TextStyle): GlyphRun[] {
    this.ctx.font = `${style.fontSize}px ${style.font}`;
    const words = text.split(/\s+/).filter((w) => w.length > 0);
    const spaceWidth = this.ctx.measureText(" ").width;

    return words.map((word): GlyphRun => {
      const metrics = this.ctx.measureText(word);
      // For now, simplified glyphs. A true HarfBuzz integration would produce real glyphs.
      const glyphs: Glyph[] = word.split("").map((char, i) => ({
        char,
        width: this.ctx.measureText(char).width, // Very simplistic
        xOffset: 0, // Placeholder
        yOffset: 0, // Placeholder
      }));

      return {
        text: word,
        glyphs: glyphs,
        width: metrics.width,
        spaceWidth: spaceWidth,
        font: style.font,
        fontSize: style.fontSize,
        lineHeight: style.lineHeight,
      };
    });
  }
}
