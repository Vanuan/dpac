# Float Placement Engine: Design & Implementation Notes

This document outlines the design and implementation strategy for the `FloatPlacementEngine` (`src/layout/features/floats/FloatPlacementEngine.ts`), responsible for determining the final `computedGeometry` and `exclusionZone` for `Float`s within the document.

## Goal

To robustly position floats based on their anchors, `floatBehavior`, `clearBehavior`, and avoid collisions, iteratively refining their positions until stable.

## Problem Statement

Floats are anchored to content (e.g., a paragraph) but visually flow independently, pushing text around them. Their final position depends on where their anchor content lands *and* the positions of other floats and frames. This creates a circular dependency, requiring an iterative approach.

## Core Component: `FloatPlacementEngine`

The `FloatPlacementEngine` will take all `Float`s defined for a page and, through an iterative process, return a list of `ResolvedFloat`s with their final computed positions.

### Key Method: `placeFloats(allFloats: Float[], frames: Frame[], contentForPage: ContentUnit[]): ResolvedFloat[]`

*   **Inputs:**
    *   `allFloats`: The initial, unplaced `Float` objects for the current page.
    *   `frames`: All `Frame` geometries for the page.
    *   `contentForPage`: The `ContentUnit`s (paragraphs) that will be laid out on this page. This is used to find anchor points.
*   **Output:** `ResolvedFloat[]` - A list of floats with their `computedGeometry` and `exclusionZone` determined.

### Design Considerations: Iterative Placement Algorithm

The placement of floats is an iterative process, commonly:

1.  **Initial Guess:** Make an initial rough placement for all floats.
2.  **Layout Text:** Perform text layout using `FlowEngine` and `LineBreaker`, considering the current float positions (via `FloatExclusionManager`).
3.  **Refine Float Positions:** Based on the new text layout (where anchor points actually landed, where vertical space is available), re-calculate float positions.
4.  **Repeat:** Go back to step 2 if float positions changed significantly, until positions stabilize or `maxIterations` is reached.

#### Iteration Details:

1.  **Initialize `ResolvedFloat`s (First Pass):**
    *   For each `Float`, identify its `anchorParaId`.
    *   Estimate its `computedPageY` by finding the `anchorParaId` in `contentForPage` and assigning a rough `y` based on its index and an average `lineHeight`.
    *   Place it `x` based on `floatBehavior` (`left`/`right` relative to the containing `FlowRegion`).
    *   Set `exclusionZone = computedGeometry` (for rectangular floats).
    *   Assign `placedInFrameId` based on where its anchor *should* roughly fall.

2.  **Main Iteration Loop (within `Compiler`):**

    ```typescript
    let previousFloatsState: ResolvedFloat[] = [];
    let currentFloatsState = initialResolvedFloats;
    let iterations = 0;

    do {
        previousFloatsState = currentFloatsState;
        // Step A: Perform full text layout with currentFloatsState
        const layoutResults = flowEngine.threadFrames(
            contentUnitsForPage, frames, currentFloatsState
        );

        // Step B: Refine float positions based on layoutResults
        currentFloatsState = refineFloatPositions(previousFloatsState, layoutResults, frames, contentUnitsForPage);

        iterations++;
    } while (
        !areFloatStatesEqual(previousFloatsState, currentFloatsState) &&
        iterations < MAX_FLOAT_ITERATIONS
    );

    return currentFloatsState;
    ```

#### `refineFloatPositions` Function (Core Logic)

This function takes the current `ResolvedFloat`s and the new text layout, then tries to adjust float `y` (and potentially `x`) positions.

*   **Anchor-based Y Adjustment:**
    *   For each `float`, find its `anchorParaId` in the `layoutResults`.
    *   Determine the actual `y` position where the anchor paragraph's first line was placed.
    *   Adjust `float.computedPageY` to align with this anchor (with optional offsets).
*   **Collision Detection & Resolution:**
    *   Check for vertical overlap with other `ResolvedFloat`s.
    *   If `float.clearBehavior` is active (e.g., `clear: 'both'`), ensure the float's top is below any preceding clearing floats.
    *   If collision detected, push the current float down until it clears the obstacle. This can be complex for `floatBehavior: 'center'`.
*   **Frame Containment:** Ensure `float.computedGeometry` remains within its `placedInFrameId`'s `geometry`.
*   **`floatBehavior` (Left/Right/Center/Wrap):**
    *   `left`/`right`: The `x` position is fixed to the left/right edge of the frame (or a small offset).
    *   `center`: The `x` position is centered within the *available* space (may need to query `FloatExclusionManager` for available space *before* the float is placed). This is harder.
    *   `wrap`: Text flows around the float, which is already handled by `FloatExclusionManager`'s variable line widths. `floatBehavior` primarily determines the float's `x` position.

#### Key Helper Functions (`src/layout/features/floats/utils.ts`)

*   `doRectsIntersect(rect1, rect2)`: Checks for collision.
*   `findContentUnitPlacement(contentUnitId, layoutResults)`: Finds the actual `y` position of a content unit (paragraph) in the laid out lines.

## Challenges & Future Enhancements (Phase 2+)

*   **Float Order:** The order of `float`s can affect placement. A robust system might sort floats by their anchor position or priority.
*   **"Stuck" Floats:** Floats that cannot find a valid place (e.g., too large for any remaining space). The engine should report these.
*   **Cross-Frame Floats:** Floats that span multiple frames or even multiple pages. This requires a more global placement algorithm.
*   **Float "Pulling":** Floats might be allowed to pull their anchor text down if there's sufficient empty space below, rather than always pushing down.
*   **Float Spreading:** Distributing floats evenly across available space.
*   **Non-Rectangular Floats:** When `float.originalGeometry.shapeType` is `circle` or `polygon`, collision detection and placement becomes much harder (e.g., polygon-polygon intersection).

---
