# DPAC Layout System: Testing Strategy

This document outlines a comprehensive testing strategy for the DPAC layout system, ensuring correctness, robustness, and performance across all modules and the integrated pipeline.

## Goal

To establish a testing framework that covers unit-level logic, integration between modules, visual output, and performance benchmarks.

## 1. Unit Tests (Jest/Vitest)

*   **Focus:** Individual classes, public methods, and utility functions, ensuring deterministic outputs for given inputs.
*   **Scope:**
    *   **`Composer.ts`:**
        *   Paragraph segmentation (various newlines, leading/trailing spaces).
        *   `ContentUnit` parsing (Markdown -> Heading, Paragraph, Span, FloatPlaceholder).
        *   Cursor movement (`peek`, `consume`, `prepend`, `setCursor`).
    *   **`TextShaper.ts`:**
        *   Word measurement (basic `ctx.measureText` vs. `HarfBuzz` output representation).
        *   Hyphenation point detection (mock or simple algorithm).
        *   `GlyphRun` structure correctness.
    *   **`LineBreaker.ts` (Knuth-Plass):**
        *   Correct `BreakPoint` selection for various text lengths and target widths.
        *   Badness calculation for underfull/overfull lines, hyphenation, consecutive bad breaks.
        *   Justification logic (space distribution).
        *   Behavior with dynamic line widths (varying `LineSegment`s from `getAvailableWidth`).
        *   Handling of unbreakable words or lines.
    *   **`FloatExclusionManager.ts`:**
        *   Correct `LineSegment` subtraction for overlapping/non-overlapping rectangles.
        *   Handling of multiple floats at the same `yOffset`.
        *   `clearBehavior` logic for advancing `yOffset`.
        *   Non-rectangular float intersections (Phase 2+).
    *   **`FloatPlacementEngine.ts`:**
        *   Anchor-based initial placement.
        *   Collision detection and resolution (pushing floats down).
        *   Frame containment.
        *   Iterative stability (converging within `maxIterations`).
    *   **`PageMaster.ts`:**
        *   Variant resolution (correct frames/floats returned for given `VariantKey`).
        *   Hierarchical component traversal.
        *   Inheritance and overrides (Phase 2+).
    *   **`utils/geometry.ts` / `features/floats/utils.ts`:**
        *   `getRectLineIntersections`, `doRectsIntersect`, `getPolygonLineIntersections` (if implemented).

## 2. Integration Tests (Jest/Vitest)

*   **Focus:** Interaction between modules, ensuring the pipeline works end-to-end for specific scenarios.
*   **Scope:**
    *   **Compiler + Composer + FlowEngine:**
        *   Simple text flowing through multiple columns and pages without floats.
        *   Correct pagination boundaries.
        *   Overflow handling across frames and pages.
    *   **Compiler + Floats:**
        *   Text flowing around a `left` float and a `right` float.
        *   Floats placed correctly relative to their anchor paragraph.
        *   `clearBehavior` correctly pushing text down.
        *   Multiple floats interacting on a single page/column.
    *   **Compiler + PageMaster:**
        *   Switching `masterType` or `variantKey` correctly alters page layout.
        *   Content reflows correctly with different frame geometries.
    *   **Mixed Content:** Layout of headings, blockquotes, and paragraphs together.

## 3. Visual Regression Tests (Playwright/Cypress/Storybook with Chromatic)

*   **Focus:** Pixel-perfect verification of the rendered output on the Canvas.
*   **Setup:**
    *   Create a set of known input scenarios (content, master page, variants).
    *   Render each scenario to an off-screen canvas.
    *   Capture a screenshot of the canvas.
    *   Compare the screenshot against a baseline image.
*   **Scenarios:**
    *   Each `PageMaster` variant (single, two, three column).
    *   Pages with `left` and `right` floats.
    *   Edge cases: very short/long paragraphs, empty content, full pages, pages with minimal overflow.
    *   Different font sizes and line heights.
    *   Content with specific `Span` styling.
*   **Automation:** Integrate into CI/CD pipeline to automatically run tests on code changes.

## 4. Performance Benchmarks (Custom Profiling / Jest Benchmarks)

*   **Focus:** Measure the time complexity and memory usage of critical layout operations.
*   **Metrics:**
    *   Time to layout a 10-page document (target < 100ms).
    *   Time to layout a 100-page document.
    *   Time for `LineBreaker` to process a large paragraph.
    *   Time for `FloatPlacementEngine` to converge with many floats.
*   **Tools:**
    *   `performance.now()` in browser environment.
    *   Node.js `perf_hooks` for backend components (if any).
    *   Jest's benchmark capabilities.
*   **Scenarios:**
    *   Vary document length.
    *   Vary number of columns.
    *   Vary number and complexity of floats.
    *   Measure impact of font choice.

## 5. Script Coverage Tests

*   **Focus:** Ensure correct rendering for various writing systems.
*   **Scenarios (once HarfBuzz-like shaping is in place):**
    *   English (LTR).
    *   Arabic/Hebrew (RTL, complex shaping, bidirectional text).
    *   CJK (complex glyphs, different line breaking rules).
    *   Indic scripts (glyph reordering, conjuncts).
*   **Verification:** Visual inspection and specific text metrics.

## 6. Code Coverage

*   Aim for high code coverage (e.g., >80-90%) with tools like `Cypress Code Coverage` or `Jest Coverage Reporter`.

---
