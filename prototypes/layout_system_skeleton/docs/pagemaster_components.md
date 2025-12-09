# PageMaster as Component System: Design & Implementation Notes

This document details the design and implementation strategy for evolving the `PageMaster` module (`src/layout/core/PageMaster.ts`) into a robust, component-based templating system akin to Figma's variants and component instances.

## Goal

Enable `PageMaster` to define reusable, hierarchical page layouts with advanced variant selection and (eventually) inheritance and overrides, as specified in `task.md`.

## Current State (`PageMaster.ts`)

*   Defines hardcoded `PageMasterSnapshot`s (`SingleColumn`, `TwoColumn`, `ThreeColumn`).
*   Each master has a `getFrames` method that returns an array of simple `Frame` objects.
*   Basic `VariantKey` (`side`, `section`) is supported.
*   Introduced `getFloats` as a method for a master to define page-specific floats.

## Desired Enhancements: Component-Based Design

Instead of just arrays of flat `Frame`s, a page master should conceptually be a tree of "layout components."

### 1. Master Page Structure

```typescript
export interface LayoutComponent {
    id: string;
    type: 'frame' | 'group' | 'static-area'; // 'frame' for FlowRegion, 'group' for containers
    geometry: Rect; // Relative to parent component or page
    children?: LayoutComponent[];
    // Properties for variants, inheritance, overrides
    variants?: { [key: string]: string[] }; // Defines available variants for this component
    selectedVariant?: { [key: string]: string }; // The specific variant chosen for this instance
    baseComponentId?: string; // For inheritance/overrides
    // Frame-specific properties (if type === 'frame')
    frameType?: FrameType;
    threadingBehavior?: ThreadingBehavior;
    // Float-specific properties (if it's a float container)
    floats?: Float[]; // Floats defined *within* this component
}

export interface PageMasterDefinition {
    name: string;
    rootComponent: LayoutComponent; // The top-level component for the master
    threadingOrder: string[]; // IDs of flow-regions in threading order
}
```

### 2. Variant System (`PageMaster.ts`)

*   **Component-Level Variants:** Each `LayoutComponent` can define its own variants.
    *   Example: A `header` component might have `variant: 'with-logo' | 'without-logo'`.
    *   The `Compiler` would pass a global `VariantKey` for the page, and components resolve their specific variant based on rules.
*   **Variant Resolution:**
    *   The `PageMaster.resolvePage(variantKey, canvasWidth, canvasHeight)` method would recursively traverse the `rootComponent` tree.
    *   At each component, it applies the `variantKey` to determine its final `geometry` and properties.
    *   **Rule Engine:** A simple rule engine (e.g., `if (pageVariant.side === 'left') then component.variant = 'left-margin'`) might be needed.

### 3. Inheritance and Overrides (Phase 2+)

*   **`baseComponentId`:** A `LayoutComponent` could specify a `baseComponentId` from which it inherits properties.
*   **Property Overrides:** An instance of a component can override properties from its base component.
    *   Example: A specific page might override the `width` of a column defined in the master.
*   **Layout Propagation:** Changes in a parent component's geometry would propagate down to its children.

### 4. Floats Defined in Master Pages

*   Master pages should be able to define static floats (e.g., a decorative graphic) or default dynamic floats.
*   **Placement:** These floats would be processed by the `FloatPlacementEngine` along with content-anchored floats.

### 5. `getFrames` and `getFloats` Evolution

*   Instead of returning flat arrays, `PageMaster.resolvePage` would return a full `PageMasterSnapshot` that includes the resolved `LayoutComponent` tree and the final list of `Frame`s and `Float`s derived from it.
*   The `threadingOrder` would specify which `FlowRegion` IDs from the resolved `Frame`s should be threaded.

## Integration with Compiler

*   The `Compiler` will call `pageMaster.resolvePage(variantKey, ...)` to get the fully resolved `Frame`s and `Float`s for the current page.
*   This would replace the direct calls to `master.getFrames` and `master.getFloats`.

## Benefits of Component-Based Approach

*   **Reusability:** Define headers, footers, sidebars once and reuse them across masters.
*   **Consistency:** Ensure consistent spacing and alignment across pages by defining components.
*   **Flexibility:** Easily create new page layouts by combining existing components and applying variants.
*   **Maintainability:** Changes to a component definition propagate to all its instances.

---
