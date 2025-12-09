# DPAC Layout System: Next Steps & Shortcomings (Development Tasks)

This document outlines the immediate next steps and existing shortcomings in the DPAC (Digital Publishing Architecture Consortium) component-based page layout system. It builds upon the initial `task.md` specification and integrates the newly established multi-file library structure.

**Current Status:**

*   **Architectural Foundation:** The core DPAC modular architecture (Composer, Flow Engine, Page Master, Compiler) has been established in `src/layout/core`.
*   **Basic Pagination & Multi-Column Flow:** The `Compiler` successfully orchestrates multi-page documents with multi-column text threading.
*   **Module Interfaces:** Essential types (`src/layout/types`) and class skeletons for new features (Knuth-Plass, Floats) are in place.
*   **React Demo (`src/App.tsx`):** The application integrates the new library, demonstrating basic layout and navigation.
*   **Float Integration (Basic):** Skeletons for `FloatExclusionManager` and `FloatPlacementEngine` are integrated, with very simplified logic to show the architectural hook points.

**Overall Goal:** Fully implement Phase 1 of the `task.md` specification, focusing on **Knuth-Plass line breaking**, **HarfBuzz-like text shaping**, and robust **Rectangular Base + Float Exclusions** for text flow.

---

## 🚀 Phase 1 - Core Implementation Tasks

### 1. Core Architectural Enhancements (General)

*   [x] **Comprehensive Error Handling:** Implement robust error reporting and recovery mechanisms throughout the layout pipeline (e.g., content that cannot fit, invalid frame definitions).
*   [ ] **Performance Optimization:** Profile and optimize layout algorithms, especially for `LineBreaker` and `FloatPlacementEngine`. (See: [Performance Targets and Metrics](docs/performance_targets.md))
*   [ ] **Immutability Enforcement:** Review modules to ensure strict adherence to immutable data flows and avoid cross-module state mutation.
*   [x] **Contextual Logging:** Add detailed logging capabilities to trace layout decisions and aid debugging.

### 2. Composer Module (`src/layout/core/Composer.ts`)

*   [ ] **Rich Content Units:** Expand `ContentUnit` and `Paragraph` interfaces to include properties for:
    *   Inline styles (e.g., `Span` units for bold, italic).
    *   Explicit float references (`FloatPlaceholder` objects).
    *   Block-level elements (e.g., `BlockQuote`, `Heading`).
    (See: [Composer Enhancements Design](docs/composer_enhancements.md))
*   [ ] **Advanced Content Parsing:** Implement more sophisticated parsing for `rawContent` (e.g., Markdown-like syntax) to generate diverse `ContentUnit`s.
*   [ ] **Float Anchoring:** Introduce mechanisms for floats to anchor to specific words or character ranges within a paragraph (e.g., `anchorWordIndex`).
*   [ ] **Composer State Management:** Refine `prepend` and `setCursor` to handle mixed `ContentUnit` types correctly, especially when overflowing content is pushed back.

### 3. TextShaper Module (`src/layout/core/TextShaper.ts`)

*   [ ] **HarfBuzz Integration (Simulation/Bridge):**
    *   [ ] **Advanced Glyph Structs:** Enhance `Glyph` and `GlyphRun` interfaces to store detailed shaping information (e.g., cluster ID, OpenType features applied, true X/Y offsets, advance width).
    *   [ ] **Cross-Browser Font Metrics:** Implement a more accurate text measurement strategy that goes beyond `ctx.measureText` to account for font features and potentially use WebAssembly HarfBuzz ports if performance critical.
    *   [ ] **Hyphenation Points:** Add logic to identify potential hyphenation break points within words (using a dictionary or algorithm like Hyphenator.js).
    (See: [HarfBuzz Text Shaping Notes](docs/harfbuzz_shaping_notes.md))
*   [ ] **Bidi Text Support:** Implement logic to handle bidirectional text (e.g., Arabic, Hebrew) correctly, including visual reordering (via HarfBuzz/FriBidi integration).
*   [ ] **Language-Specific Shaping:** Allow `TextShaper` to consider language tags for specific typographic rules.

### 4. LineBreaker Module (`src/layout/core/LineBreaker.ts`)

*   [ ] **Full Knuth-Plass Algorithm:**
    *   [ ] **Build Node List:** Convert `GlyphRun`s (words) and potential spaces/hyphenation points into Knuth-Plass `Node`s (word, glue, penalty).
    *   [ ] **Dynamic Width Adaptation:** Modify `knuthPlassAlgorithm` to accept a `getAvailableWidth` function (from `FloatExclusionManager`) that returns line segments for dynamic widths.
    *   [ ] **Badness Calculation:** Implement comprehensive `calculateBadness` functions in `src/layout/features/knuth-plass/penalties.ts` considering: Justification, Hyphenation penalties, Consecutive bad breaks, Line stack issues (e.g., rivers).
    *   [ ] **Optimal Path Finding:** Implement the core dynamic programming algorithm to find the optimal sequence of break points that minimizes total "demerits."
    *   [ ] **Justification:** Support left, right, center, and justified text alignment by distributing extra space (glue) optimally.
    (See: [Knuth-Plass Line Breaking Design](docs/knuth_plass_design.md))
*   [ ] **Soft Hyphens:** Integrate identified hyphenation points from `TextShaper` into the Knuth-Plass algorithm.
*   [ ] **Single Word Overflow:** Handle cases where a single word is wider than the available line segment (e.g., forced break, truncation, scaling).

### 5. Float Management (Exclusion & Placement)

#### 5.1 FloatExclusionManager (`src/layout/features/floats/FloatExclusionManager.ts`)

*   [ ] **Robust Interval Management:** Refine `getAvailableWidth` to correctly handle overlapping float exclusion zones, complex subtraction, and merging of resulting line segments. Consider a sweep-line algorithm or interval tree for efficiency and correctness.
*   [ ] **Multi-Segment Lines:** Ensure `getAvailableWidth` can return multiple non-contiguous `LineSegment`s if a float splits the text area horizontally.
*   [ ] **Non-Rectangular Float Exclusion (Phase 2):** Extend `getAvailableWidth` to calculate exclusion zones for `circle`, `polygon`, or `bezier` float shapes (using `getPolygonLineIntersections` etc.).
*   [ ] **Clear Behavior Implementation:** Implement `clear` logic (`left`, `right`, `both`) to push text below floats as needed.
(See: [Float Exclusion Management Design](docs/float_exclusion_design.md))

#### 5.2 FloatPlacementEngine (`src/layout/features/floats/FloatPlacementEngine.ts`)

*   [ ] **Iterative Placement & Refinement:**
    *   [ ] Implement a loop that iteratively `placeFloats` -> `threadFrames` -> `refineFloatPositions`.
    *   [ ] **Convergence Check:** Determine when float positions have stabilized or if an optimal position cannot be found within `maxIterations`.
    *   [ ] **Anchor Resolution:** Precisely resolve float Y-positions based on the actual rendered position of their `anchorParaId` (or `anchorWordIndex`).
*   [ ] **Collision Detection:** Ensure floats do not overlap each other (unless explicitly allowed).
*   [ ] **Float Prioritization:** Implement rules for floats that compete for the same space (e.g., smaller floats, earlier floats, explicit priority).
*   [ ] **Float Geometry Adjustment:** Allow floats to adjust their size or position within reasonable constraints if ideal placement is not possible.
*   [ ] **"Run-around" Floats:** Support floats that are inside the text flow but allow text to wrap around them on all sides (requires dynamic width queries to `FloatExclusionManager` from `LineBreaker`).
(See: [Float Placement Engine Design](docs/float_placement_design.md))

### 6. PageMaster Module (`src/layout/core/PageMaster.ts`)

*   [ ] **Component-Based Master Pages:**
    *   [ ] Implement a more hierarchical `PageMasterSnapshot` structure, allowing frames to be nested or inherit properties.
    *   [ ] Define more expressive variant selectors (e.g., `PageKind: 'first-page'`, `SectionType: 'chapter-start'`).
    *   [ ] Implement master page inheritance (e.g., a base master page for all and a derived one for specific sections).
    (See: [PageMaster as Component System Design](docs/pagemaster_components.md))
*   [ ] **Float Definitions in Master:** Allow master pages to define static floats (e.g., decorative graphic) or specify default behaviors for dynamic floats.
*   [ ] **Dynamic Frame/Float Generation:** Implement logic within `getFrames` and `getFloats` to generate frames/floats based on variant keys (e.g., different numbers of columns for `landscape` vs `portrait` variants).
*   [ ] **Frame Threading Order:** Ensure `threadingOrder` correctly reflects the logical flow of text across frames on a page.

### 7. Compiler Module (`src/layout/core/Compiler.ts`)

*   [ ] **Iterative Layout Loop:** Fully implement the iterative loop for float placement and text reflow, ensuring stability and efficiency.
*   [ ] **Content Unit Tracking:** Refine `composer.setCursor` and overflow handling to accurately account for partially placed paragraphs, mixed content units, and floats that might consume or displace text.
*   [ ] **"Too Many Pages" Check:** Implement a safeguard to detect and prevent infinite loops if content cannot be placed (e.g., unplaceable floats, content too large for any frame).
*   [ ] **Layout Report/Diagnostics:** Generate a report after compilation detailing layout decisions, warnings (e.g., overfull lines, unplaced floats), and performance metrics.

### 8. UI/Rendering Enhancements (`src/App.tsx`)

*   [ ] **Render Floats:** Improve rendering of `ResolvedFloat`s to visually distinguish their type (e.g., image placeholder, pull quote) and boundary.
*   [ ] **Visual Debugging:** Add options to visualize:
    *   Knuth-Plass "badness" (e.g., highlight overfull/underfull lines).
    *   Float exclusion zones.
    *   Anchor points for floats.
    *   Line break opportunities.
*   [ ] **Content Unit Display:** If Composer is enhanced, display parsed content units in the UI.
*   [ ] **Dynamic Canvas Sizing:** Allow canvas dimensions to be dynamic or configurable.
*   [ ] **Responsive Design:** Ensure the React component itself is responsive.

### 9. Testing

*   [ ] **Unit Tests:** Implement comprehensive unit tests for all modules and utility functions.
*   [ ] **Integration Tests:** Develop integration tests for the full layout pipeline across various scenarios.
*   [ ] **Visual Regression Tests:** Set up visual regression testing to ensure pixel-perfect output.
*   [ ] **Performance Benchmarks:** Establish benchmarks for layout time and critical operations.
*   [ ] **Script Coverage Tests:** Ensure correct rendering for various writing systems (English, Arabic/RTL, CJK, Indic).
*   [ ] **Code Coverage:** Aim for high code coverage (e.g., >80-90%).
(See: [Testing Strategy](docs/testing_strategy.md))

### 10. Documentation & Refinement

*   [ ] **JSDoc/TSDoc Comments:** Add detailed comments to all interfaces, classes, and public methods.
*   [ ] **Architectural Diagrams:** Update/create diagrams (`task.md` already mentioned this) reflecting the current implementation, especially for float interaction.
*   [ ] **Cookbook/Examples:** Create small, focused examples demonstrating specific features (e.g., a float demo, a Knuth-Plass tuning example).
*   [ ] **Glossary:** Define key terms used in the system.

---

**Priority:** High for items directly contributing to the "Rectangular Base + Float Exclusions", Knuth-Plass, and HarfBuzz-like shaping.
**Effort:** This represents a multi-person, multi-month effort for a production-ready system.
