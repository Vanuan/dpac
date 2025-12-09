# DPAC Layout System: Architecture Overview

This document provides a high-level overview of the Digital Publishing Architecture Consortium (DPAC) layout system, emphasizing its modular design and the responsibilities of each core component.

## Core Modules

1.  **Composer:**
    *   **Responsibility:** Transforms raw authored content (e.g., Markdown, XML) into a structured sequence of layout-able content units (paragraphs, floats, blocks, inline elements).
    *   **Key Principle:** Content preparation, semantic structuring, independent of layout geometry.
    *   **Inputs:** Raw content string, initial default styles.
    *   **Outputs:** Stream of `ContentUnit` objects.

2.  **TextShaper:**
    *   **Responsibility:** Takes raw text segments and `TextStyle` information, applies font shaping (glyph selection, positioning, kerning, ligatures), and determines precise metrics for each glyph and word.
    *   **Key Principle:** Accurate typographic measurement and complex script handling (e.g., HarfBuzz integration).
    *   **Inputs:** Text string, `TextStyle`.
    *   **Outputs:** `GlyphRun` objects (sequence of shaped `Glyph`s with metrics).

3.  **LineBreaker:**
    *   **Responsibility:** Breaks `GlyphRun` sequences (representing paragraphs) into individual lines, optimizing for aesthetic spacing and hyphenation (Knuth-Plass algorithm). It interacts with the `FloatExclusionManager` to understand available line widths.
    *   **Key Principle:** Typographically optimal line breaking, responsive to dynamic region shapes.
    *   **Inputs:** `GlyphRun`s for a paragraph, dynamic `LineSegment`s (available width per Y), `maxHeight`.
    *   **Outputs:** `LineBreakResult` (list of `PlacedLine`s, `remainingRuns`).

4.  **FlowEngine:**
    *   **Responsibility:** Threads `ContentUnit`s through a sequence of `Frame`s (e.g., columns on a page). It coordinates with `LineBreaker` to fill frames and manages overflow between threaded frames. It also considers the placement of `ResolvedFloat`s.
    *   **Key Principle:** Sequential content flow, respecting frame boundaries and float exclusions.
    *   **Inputs:** `ContentUnit` stream, `Frame` definitions, `ResolvedFloat`s.
    *   **Outputs:** `FrameLayoutResult` for each frame, `overflow` content.

5.  **PageMaster:**
    *   **Responsibility:** Defines reusable page templates, including their `Frame` layouts, `Float` definitions, and threading order. It supports "Figma-like" variants to allow dynamic adaptation of page structure.
    *   **Key Principle:** Component-based page templating, separation of structure from content.
    *   **Inputs:** Variant selectors, canvas dimensions.
    *   **Outputs:** `PageMasterSnapshot` (list of `Frame`s, `Float`s, `threadingOrder`).

6.  **FloatPlacementEngine:**
    *   **Responsibility:** Determines the final `computedGeometry` and `exclusionZone` for `Float`s. This is an iterative process that considers float anchoring, collision detection, and text flow impact.
    *   **Key Principle:** Robust positioning of non-textual elements, ensuring they do not collide and correctly influence text wrapping.
    *   **Inputs:** Raw `Float` definitions, `Frame` geometries, text layout information (from `FlowEngine`).
    *   **Outputs:** List of `ResolvedFloat`s.

7.  **Compiler:**
    *   **Responsibility:** The orchestrator of the entire layout pipeline. It manages the pagination loop, selects `PageMaster` variants, coordinates between `Composer`, `FloatPlacementEngine`, and `FlowEngine`, and handles document-level overflow.
    *   **Key Principle:** Top-level control flow, ensuring a complete and coherent document layout.
    *   **Inputs:** Raw content, master page settings, variant selection logic.
    *   **Outputs:** A list of `Page` objects, each representing a fully laid out page.

## Key Interactions

*   **Compiler <-> Composer:** Compiler requests content, Composer provides structured units.
*   **Compiler <-> PageMaster:** Compiler requests frame definitions for a page based on variants.
*   **Compiler <-> FloatPlacementEngine:** Compiler orchestrates the iterative placement of floats.
*   **Compiler <-> FlowEngine:** Compiler passes content and frames (and resolved floats) to FlowEngine for layout.
*   **FlowEngine <-> LineBreaker:** FlowEngine delegates line breaking of paragraphs to LineBreaker.
*   **LineBreaker <-> TextShaper:** LineBreaker requests shaped text and metrics from TextShaper.
*   **LineBreaker <-> FloatExclusionManager:** LineBreaker queries FloatExclusionManager for available line segments (widths) at specific Y-coordinates.
*   **FloatExclusionManager <-> FloatPlacementEngine:** FloatExclusionManager uses the `exclusionZone` from `ResolvedFloat`s (output of FloatPlacementEngine).

This modular design promotes reusability, testability, and maintainability, allowing individual components to be developed and optimized independently.
