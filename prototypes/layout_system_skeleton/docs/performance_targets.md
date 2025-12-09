Layout System: Performance Targets and Metrics

This document defines the key performance targets and metrics for the DPAC layout system, ensuring it meets expectations for responsive and efficient document generation.

## Overall Goal

Achieve near real-time layout performance for typical publishing documents, enabling interactive editing experiences and rapid document compilation.

## Key Metrics

1.  **Document Layout Time (End-to-End):**
    *   **Definition:** The total time taken by the `Compiler.layoutDocument()` method to process raw content and produce a complete list of `Page` objects.
    *   **Target (10 pages, 2-column, 2-3 floats per page):** < 100 milliseconds.
    *   **Target (100 pages, 2-column, 2-3 floats per page):** < 1-2 seconds.
    *   **Target (Single page, complex layout, 10+ floats):** < 50 milliseconds.
    *   **Considerations:** This metric will heavily depend on `TextShaper` (especially if real HarfBuzz is used), `LineBreaker` (Knuth-Plass complexity), and `FloatPlacementEngine` (number of iterations).

2.  **Paragraph Line Breaking Time:**
    *   **Definition:** Time taken by `LineBreaker.breakParagraph()` for a single, moderately sized paragraph (e.g., 500 words).
    *   **Target:** < 5-10 milliseconds.
    *   **Considerations:** The Knuth-Plass algorithm's efficiency is crucial here. Dynamic width queries from `FloatExclusionManager` add overhead.

3.  **Float Placement Convergence Time:**
    *   **Definition:** Time taken by `FloatPlacementEngine.placeFloats()` (and its iterative loop within the `Compiler`) to find stable float positions.
    *   **Target (10 floats):** < 20-50 milliseconds (total across iterations).
    *   **Considerations:** The number of iterations, complexity of collision detection, and float-to-float interactions are key factors. Limiting `MAX_FLOAT_ITERATIONS` is a control.

4.  **Float Exclusion Query Time:**
    *   **Definition:** Time taken by `FloatExclusionManager.getAvailableWidth()` for a single `yOffset` query.
    *   **Target:** < 0.1-0.5 milliseconds (should be very fast, as called frequently by `LineBreaker`).
    *   **Considerations:** The efficiency of the interval subtraction algorithm (sweep-line vs. naive iteration) and the number of active floats.

5.  **Text Shaping Time (per GlyphRun/Word):**
    *   **Definition:** Time taken by `TextShaper.shape()` for an average word.
    *   **Target (simulation):** < 0.01 milliseconds.
    *   **Target (real HarfBuzz WASM):** < 0.1-0.5 milliseconds (per word, excluding initial font loading).
    *   **Considerations:** Real HarfBuzz will be slower than `ctx.measureText` but provides higher quality. Caching shaped glyph runs is essential.

6.  **Canvas Rendering Time (per Page):**
    *   **Definition:** Time taken to execute `renderPage()` in `src/App.tsx`.
    *   **Target:** < 10-20 milliseconds.
    *   **Considerations:** Number of lines, number of frames, drawing complexity (e.g., many individual `fillText` calls).

## Strategies for Optimization

*   **Caching:**
    *   Cache `TextShaper` results (`GlyphRun`s) per word/style combination.
    *   Cache `FloatExclusionManager` results per `yOffset` (if float positions are stable).
    *   Cache `Knuth-Plass` line break solutions for paragraphs (if content/context unchanged).
*   **Efficient Data Structures:** Use interval trees or sweep-line algorithms for geometric operations in `FloatExclusionManager`.
*   **Batch Processing:** Where possible, process multiple items (e.g., lines, floats) in optimized batches.
*   **Algorithm Choice:** Knuth-Plass is performant, but its parameters (penalties, tolerances) can affect performance.
*   **Web Workers:** Offload heavy computations (e.g., large document layout) to Web Workers to keep the main UI thread responsive.
*   **Lazy Loading/Rendering:** For very long documents, only layout/render pages that are currently visible or nearby.

## Benchmarking Setup

*   Use `performance.now()` in browser JavaScript.
*   For Node.js components (if any are extracted), use `perf_hooks`.
*   Establish clear test fixtures with varying document lengths, complexities, and content types.
*   Run benchmarks in consistent environments (e.g., headless browser in CI).

---
