# Knuth-Plass Line Breaking: Design & Implementation Notes

This document details the design considerations and implementation strategy for the Knuth-Plass (KP) line breaking algorithm in the DPAC layout system. KP is crucial for achieving high-quality, typographically optimal paragraph breaks.

## Goal

Replace the current greedy line breaking in `src/layout/core/LineBreaker.ts` with a full Knuth-Plass algorithm, capable of dynamic line widths (float exclusions) and comprehensive badness calculations.

## Algorithm Overview

Knuth-Plass treats line breaking as an optimization problem: finding a sequence of breaks that minimizes the "badness" of the entire paragraph. It uses dynamic programming to efficiently search for this optimal solution.

### Key Steps:

1.  **Node Generation:** Convert `GlyphRun`s (words) and potential spaces/hyphenation points into a sequence of Knuth-Plass "nodes" (`word`, `glue`, `penalty`).
2.  **Badness Calculation:** For each possible line segment (from `i` to `j` in the node sequence), calculate its "badness" based on its stretch/shrink ratio, hyphenation, and other typographic rules.
3.  **Optimal Path Search:** Use dynamic programming to find the path through the nodes (representing breaks) that results in the minimum total "demerits" for the entire paragraph.
4.  **Line Construction:** Once optimal break points are found, construct `PlacedLine` objects.
## `src/layout/features/knuth-plass/` Structure

*   `algorithm.ts`: Contains the main KP dynamic programming logic.
*   `penalties.ts`: Houses functions for calculating badness, penalties (hyphenation, consecutive bad breaks, etc.), and demerits.
*   `types.ts`: Defines internal KP-specific data structures (`KnuthPlassNode`, `KnuthPlassActiveNode`).

## Design Considerations

### 1. Dynamic Line Widths

*   **Integration Point:** The `LineBreaker.breakParagraph` method will pass a function `getAvailableWidth(yOffset, lineCount)` to `knuthPlassAlgorithm`. This function will query `FloatExclusionManager` for the `LineSegment`s available at a specific vertical offset within the frame.
*   **KP Adaptation:** The KP algorithm will need to iterate through possible line breaks, and for each potential line, query its effective `targetLength` (and stretch/shrink limits) from the `getAvailableWidth` function. This introduces variability in target line length, which KP can handle.

### 2. Badness Calculation (`penalties.ts`)

*   **Stretch/Shrink Ratio:**
    *   `r = (actual_width - target_width) / total_stretch_or_shrink_potential`
    *   Badness typically `r^3` or `r^2`.
*   **Hyphenation:**
    *   Penalties for lines ending with hyphens (especially consecutive ones).
    *   Penalties for starting a line with a hyphen.
*   **Consecutive Bad Lines:** Penalties for multiple lines in a row with high badness or similar justification issues ("rivers").
*   **User Preferences:** Potentially expose parameters for `tolerance` (how much stretch/shrink is allowed before infinity badness).

### 3. Hyphenation

*   **Pre-computation:** `TextShaper` should identify all valid hyphenation points within words (e.g., using a language-specific hyphenation dictionary or algorithm).
*   **Node Representation:** These hyphenation points will be represented as `penalty` nodes in the KP sequence, with specific penalties.

### 4. Justification

*   **Space Distribution:** Once an optimal line break is chosen, the `LineBreaker` will use the calculated stretch/shrink ratio to distribute extra space (or reduce it) across the `glue` nodes (spaces between words) to achieve justified alignment.
*   **Letter Spacing (Optional):** For very tight lines, KP can optionally distribute space by adjusting letter spacing as well, but this adds complexity and typically comes with higher penalties.

### 5. Infinite Badness / Unbreakable Lines

*   The algorithm must gracefully handle cases where a line cannot be broken without exceeding `max_stretch` or falling below `min_shrink` (resulting in `Infinity` badness).
*   Strategies: Allow a small amount of "tolerance," or in extreme cases, allow "overfull" boxes with very high penalties.

### 6. Paragraph-Independent Layout (DPAC Principle)

*   The KP algorithm applies to a single paragraph at a time. This aligns with the DPAC principle of paragraph-independent layout, making it suitable for threading across frames without needing to re-layout entire document sections.

## Integration with LineBreaker

The `LineBreaker.breakParagraph` method will:
1.  Receive `glyphRuns` for a paragraph.
2.  Call `knuthPlassAlgorithm` with the `glyphRuns`, the `getAvailableWidth` function, and other parameters.
3.  The `knuthPlassAlgorithm` will return optimal `BreakPoint`s.
4.  `LineBreaker` will then construct `PlacedLine` objects based on these break points, calculating final `xOffset` for justification.

## Future Enhancements (Phase 2+)

*   **Micro-typography:** Fine-tuning line breaks with optical alignment, hanging punctuation.
*   **Composite Glues:** Handling more complex spacing structures.
*   **Multi-language Hyphenation:** Integrating dictionaries for various languages.

---
