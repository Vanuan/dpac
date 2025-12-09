# HarfBuzz Text Shaping: Simulation & Integration Notes

This document outlines the strategy for integrating (or simulating) HarfBuzz text shaping capabilities into the `TextShaper` module. True HarfBuzz integration often involves WebAssembly bindings or server-side rendering, but we can enhance our `TextShaper` to represent the *output* of such a system.

## Goal

Improve `TextShaper` to provide more accurate `GlyphRun` and `Glyph` data, representing what a HarfBuzz-powered shaping engine would produce, thereby enabling better typographic control for `LineBreaker` and rendering.

## Current Shortcoming (`TextShaper.ts`)

The current `TextShaper` uses `canvas.getContext('2d').measureText()`, which is:
*   **Basic:** Provides basic width but no detailed glyph information, kerning, ligatures, or complex script handling.
*   **Context-Dependent:** Relies on the browser's font rendering, which lacks consistent OpenType feature control.

## HarfBuzz Core Capabilities

HarfBuzz is a text shaping engine that:
*   **Processes Text:** Takes Unicode text and font data.
*   **Applies OpenType Features:** Handles ligatures, kerning, contextual alternates, small caps, etc.
*   **Shapes Glyphs:** Selects appropriate glyphs from the font.
*   **Positions Glyphs:** Calculates precise X/Y positions for each glyph.
*   **Handles Complex Scripts:** Provides correct shaping for Arabic, Indic, CJK, and other scripts with complex rules (e.g., reordering, combining characters).
*   **Works with FriBidi:** For correct bidirectional text layout (e.g., mixed English/Arabic).

## Strategy: Phased Integration

### Phase 1: Enhanced Simulation (MVP)

Instead of a full WebAssembly HarfBuzz binding (which is a significant project), we will enhance `TextShaper` to *represent* more detailed glyph data, even if the underlying `ctx.measureText` is still simplistic. This allows the `LineBreaker` and renderer to expect and utilize this richer data structure.

*   **`Glyph` Interface Enhancement:**
    *   Add `advanceWidth`: The full horizontal advance of the glyph (including spacing).
    *   Add `xOffset`, `yOffset`: Relative position adjustments due to kerning, ligatures, etc. (even if initially 0).
    *   Add `clusterId`: For grouping glyphs from the same input character (critical for complex scripts).
    *   Add `flags`: For direction, shaping features applied.
*   **`GlyphRun` Interface Enhancement:**
    *   Add `direction`: 'ltr' or 'rtl' (e.g., from FriBidi).
    *   Add `isRTL`: Boolean flag.
*   **Hyphenation Points (Simulated):** `TextShaper` can expose an array of potential hyphenation indices within a word, even if populated by a simplistic dictionary lookup for now.
*   **Basic Ligature/Kerning (Conceptual):** While `ctx.measureText` doesn't provide these, the `TextShaper` can include `xOffset` values in `Glyph`s that would *eventually* be filled by HarfBuzz, allowing the renderer to use them.

### Phase 2: WebAssembly HarfBuzz Integration

*   **WASM Binding:** Explore existing JavaScript/WebAssembly bindings for HarfBuzz (e.g., `harfbuzzjs`).
*   **Font Loading:** Load font binaries (`.ttf`, `.otf`) into the WASM module.
*   **Shaping Call:** Call the HarfBuzz WASM function with text, font, and OpenType features.
*   **Output Parsing:** Parse the WASM output (glyph IDs, positions, advances) into our `Glyph` and `GlyphRun` structures.
*   **Bi-directional (Bidi) Algorithm:** Integrate with FriBidi (often comes with HarfBuzz bindings) to handle mixed-direction text and produce correct `direction` flags for `GlyphRun`s.

## Design Considerations for `TextShaper.ts`

*   **Context Dependency:** `TextShaper` needs access to a `CanvasRenderingContext2D` for measurement *if* a WASM HarfBuzz is not used, or for fallback.
*   **Font Management:** A mechanism for loading and registering fonts (`font-face` CSS, or loading TTF/OTF files directly) will be needed.
*   **OpenType Features:** Provide an API to specify OpenType features (e.g., `liga`, `kern`, `salt`) that `TextShaper` should attempt to apply (via HarfBuzz).

## Integration with LineBreaker and Renderer

*   **LineBreaker:** Will consume the more detailed `GlyphRun`s, using `advanceWidth` for precise line fitting and `hyphenationPoints` for Knuth-Plass.
*   **Renderer:** Will draw individual `Glyph`s using their `xOffset`, `yOffset`, and `advanceWidth` for accurate rendering.

---
