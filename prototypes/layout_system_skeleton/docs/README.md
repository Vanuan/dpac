# DPAC Component Layout System Prototype

## Overview

This repository hosts a prototype of the Digital Publishing Architecture Consortium (DPAC) layout system, a modular, canvas-rendered text and content layout engine designed for high-quality digital publishing. It demonstrates a novel dual-composition engine architecture within the Flow Engine, allowing for both performant rectangular text flow and flexible artistic polygon-based layouts.

The system is built around four core architectural modules:
1.  **Composer:** Transforms raw content into structured, layout-able units (e.g., paragraphs).
2.  **Flow Engine:** Orchestrates the layout process, intelligently dispatching to specialized composition engines for line breaking, text fitting, and content threading across frames.
3.  **Page Master:** Provides component-based page templates with customizable variants, defining frame hierarchies and initial float definitions.
4.  **Compiler:** Orchestrates the entire layout pipeline, managing pagination, variant resolution, and coordinating modules.

## Key Architectural Amendment: Dual Composition Engine

A significant enhancement is the introduction of a dual composition engine architecture within the `FlowEngine`. This addresses the need for both high-performance standard layouts and expressive artistic designs:

*   **`RectangularCompositionEngine`:** Optimized for traditional multi-column, grid-based text flow with `O(1)` width lookups and efficient line breaking. It integrates float exclusion for text to wrap around rectangular elements.
*   **`PolygonCompositionEngine`:** Designed for artistic layouts where text flows within arbitrary polygonal shapes. It uses ray-casting for `O(n)` width lookups per line and performs greedy text fitting into variable-width segments. This engine also supports basic rectangular float exclusions within its polygonal bounds.

The `FlowEngine` acts as a transparent dispatcher, selecting the appropriate composition engine based on the `Frame` type (e.g., `flow-region` vs. `polygon-region`) or an explicit `compositionEngine` hint. This ensures optimal performance for common cases while providing flexibility for specialized designs, without burdening the higher-level `Compiler`.

## Implemented Features (Phase 1 Complete)

*   **Modular Architecture:** Clear separation of concerns into Composer, Flow Engine, Page Master, Compiler.
*   **Multi-Column Text Flow:** Supports layouts with one, two, or three rectangular columns.
*   **Master Page Variants:** Page Masters can define different frame layouts based on variants (e.g., `side: 'left'`/`'right'`, `section: 'opener'`/`'normal'`).
*   **Automatic Pagination:** Content automatically flows across multiple pages as needed.
*   **Frame Threading:** Content overflows from one frame to the next in a defined order.
*   **Basic Float Placement:** Floats can be anchored to paragraphs and are given an initial position (left/right).
*   **Basic Float Exclusion:** Text intelligently wraps around rectangular float exclusion zones in rectangular frames, and basic rectangular float exclusions are applied within polygon frames.
*   **NEW: Basic Polygon Text Flow:** Text flows dynamically within custom polygonal frames, with rudimentary float interaction.

## Current Status & Future Enhancements (TODOs)

This prototype has successfully implemented Phase 1 of the dual-composition engine amendment. Ongoing work and future phases will include:

*   **Advanced Typography:** Full Knuth-Plass line breaking algorithm for optimal justification and hyphenation.
*   **Complex Script Support:** Integration with HarfBuzz for advanced text shaping, including bidirectional text (e.g., Arabic, Hebrew) and CJK languages.
*   **Advanced Float Management:** Shape-aware float placement and exclusion within `PolygonCompositionEngine`.
*   **Additional Shape Types:** Support for circular and Bézier path geometries for `PolygonRegion` frames.
*   **Performance Optimizations:** Caching for ray-casting results, incremental layout, and extensive benchmarking.

## How to Run the Demo

### Prerequisites

*   Node.js (LTS version recommended)
*   npm or Yarn

### Installation

1.  Clone this repository:
    ```bash
    git clone <repository-url>
    cd dpac/prototypes/layout_system_skeleton
    ```
2.  Install dependencies:
    ```bash
    npm install
    # or
    yarn install
    ```

### Running the Application

1.  Start the development server:
    ```bash
    npm start
    # or
    yarn start
    ```
2.  Open your browser to `http://localhost:3000` (or the address indicated in your console).

### Interacting with the Demo

*   **Master Page Template:** Use the dropdown to switch between "Single Column", "Two Column", "Three Column", and **"Polygon Hero"** layouts. Observe how the text reflows instantly.
*   **Content (Edit to reflow):** Edit the text in the textarea to see the layout system dynamically reflow content across pages and frames.
*   **Pagination:** Use the "Previous" and "Next" buttons, or click on the page numbers, to navigate through the generated pages.
*   **Floats:** When using "Single Column" or "Two Column" or "Polygon Hero" masters on Page 1, you'll see a red semi-transparent box representing a float. Observe how text wraps around it. The float is tied to the `opener` variant which is active for the first page.

## Project Structure

```
dpac/prototypes/layout_system_skeleton/
└── src/
    ├── App.tsx                      # Main React component for the demo UI
    └── layout/                      # Core layout system modules
        ├── core/
        │   ├── Compiler.ts          # Orchestrates the layout pipeline
        │   ├── Composer.ts          # Prepares raw content into units
        │   ├── FlowEngine.ts        # **NEW: Dispatches to composition engines**
        │   ├── LineBreaker.ts       # Performs line breaking (greedy, awaiting KP)
        │   ├── PageMaster.ts        # Defines page templates and frames
        │   └── TextShaper.ts        # Measures glyph runs (basic shaping)
        ├── composition/             # **NEW: Specialized composition engines**
        │   ├── RectangularCompositionEngine.ts # Handles rectangular frames
        │   └── PolygonCompositionEngine.ts     # Handles polygonal frames (ray-casting)
        ├── features/                # Advanced layout features
        │   ├── floats/
        │   │   ├── FloatExclusionManager.ts # Manages exclusion zones for text wrap
        │   │   └── FloatPlacementEngine.ts  # Places floats (basic)
        │   │   └── utils.ts                 # Geometry utilities for floats
        │   └── knuth-plass/         # Knuth-Plass algorithm (stub)
        │       ├── algorithm.ts
        │       ├── penalties.ts
        │       └── types.ts
        ├── types/                   # TypeScript interfaces for all data structures
        │   ├── content.ts
        │   ├── floats.ts
        │   ├── geometry.ts
        │   ├── layout.ts
        │   └── typography.ts
        └── utils/                   # General utility functions
            └── geometry.ts
```

## License

This project is licensed under the MIT License.
