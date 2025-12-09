# Float Exclusion Management: Design & Implementation Notes

This document details the design and implementation strategy for managing float exclusion zones, which are critical for text to flow around non-textual elements within a `FlowRegion`.

## Goal

Implement a robust `FloatExclusionManager` (`src/layout/features/floats/FloatExclusionManager.ts`) that accurately calculates available horizontal `LineSegment`s for text layout at any given vertical `yOffset` within a `FlowRegion`, considering all `ResolvedFloat`s.

## Problem Statement

A `FlowRegion` is fundamentally rectangular. However, `Float`s placed within it can reduce the available horizontal space for text on specific lines. The `LineBreaker` needs to know *exactly* which `x` intervals are available on a given `y` baseline to fit text.

## Core Component: `FloatExclusionManager`

The `FloatExclusionManager` will operate on a single `FlowRegion` and a set of `ResolvedFloat`s that are placed within (or affect) that region.

### Key Method: `getAvailableWidth(yOffset: number): LineSegment[]`

*   **Input:** `yOffset` - The vertical position relative to the top of the `FlowRegion`'s `geometry.y`.
*   **Output:** An array of `LineSegment` objects `{ start: x1, end: x2 }`, sorted by `start`, representing the horizontal intervals where text can be placed at that `yOffset`.

### Design Considerations

#### 1. Initial State

*   The initial available space for any `yOffset` is the full width of the `FlowRegion` itself: `[{ start: region.x, end: region.x + region.width }]`.

#### 2. Float Intersection

*   For each `ResolvedFloat`:
    *   Check if its `exclusionZone` vertically overlaps with the `yOffset` being queried (i.e., `yOffset` falls between `float.computedGeometry.y` and `float.computedGeometry.y + float.computedGeometry.height`).
    *   If it overlaps, calculate the horizontal intersection of the float's `exclusionZone` with the line at `yOffset`. For rectangular floats, this is straightforward: `[{ start: float.exclusionZone.x, end: float.exclusionZone.x + float.exclusionZone.width }]`.
    *   For non-rectangular floats (Phase 2+), `getPolygonLineIntersections` (or similar) will be used to get potentially multiple `LineSegment`s representing the float's width at that `yOffset`.

#### 3. Interval Subtraction (Core Logic)

This is the most complex part. Given a set of `availableSegments` and a new `exclusionSegment` (from a float), we need to compute the resulting available segments.

**Example Scenario:**
*   Available: `[ (0, 100) ]`
*   Exclusion: `(30, 70)`
*   Result: `[ (0, 30), (70, 100) ]`

*   Available: `[ (0, 30), (70, 100) ]`
*   Exclusion: `(80, 120)`
*   Result: `[ (0, 30), (70, 80) ]`

*   **Algorithm (Recommended):** A **sweep-line algorithm** or an **interval tree** is ideal for robustly handling multiple overlapping exclusions and efficiently performing subtraction and merging operations.
    *   **Sweep-Line Idea:** Represent segment starts/ends as events. Sort events by x-coordinate. Iterate through sorted events, maintaining a count of active segments/exclusions. When count changes, new available segments are identified.
    *   **Simpler Approach (MVP):** For initial implementation with potentially few overlapping floats, a simpler iterative approach can be used:
        1.  Start with `availableSegments = [{ start: region.x, end: region.x + region.width }]`.
        2.  For each `exclusionSegment` from a float:
            *   Create `newAvailableSegments` list.
            *   For each `currentAvailableSegment` in `availableSegments`:
                *   Subtract `exclusionSegment` from `currentAvailableSegment`. This can result in 0, 1, or 2 new segments.
                *   Add the resulting segments to `newAvailableSegments`.
            *   Set `availableSegments = newAvailableSegments`.
        3.  After processing all floats, `sort` and `merge` any overlapping or contiguous `availableSegments`.

#### 4. Clear Behavior (`float.clearBehavior`)

*   The `clearBehavior` (`left`, `right`, `both`) on floats needs to be respected. If a float has `clear: 'both'`, then all text lines below the float's bottom edge (even if the float doesn't horizontally intersect those lines) must not appear next to *any* float. This often means advancing `yOffset` past the bottom of the clearing float.
*   **Implementation:** `FlowEngine` or `LineBreaker` may need to interact with `FloatExclusionManager` to query the highest `yOffset` required to clear a float.

#### 5. Optimization

*   **Caching:** Since `getAvailableWidth` might be called many times for consecutive `yOffset`s, caching results for `yOffset`s with no change in float intersections could be beneficial.
*   **Float Grouping:** Group floats by their vertical range to reduce the number of floats considered for a given `yOffset`.

## Integration with LineBreaker

*   The `LineBreaker` will call `floatExclusionManager.getAvailableWidth(currentY)` for each `currentY` it attempts to lay out a line.
*   The `LineBreaker` must be able to handle receiving an array of `LineSegment`s (potentially discontinuous) and attempt to fill them sequentially. If multiple segments are returned, it will fill the first, then the second, and so on, for the current line.

## Future Enhancements (Phase 2+)

*   **Non-Rectangular Exclusion Zones:**
    *   Implement `getPolygonLineIntersections` for `ShapePath`s.
    *   The interval subtraction logic needs to handle non-rectangular exclusion segments at each `yOffset`.
*   **Overlapping Floats:** Define rules for how text flows if two floats occupy the same space (e.g., higher `z-index` float takes precedence).
*   **Run-around Text:** Text flowing *into* a float's interior, but this typically means the float is part of the `TextShaper`'s output, not an exclusion.

---
