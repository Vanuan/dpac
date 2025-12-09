# Composer Enhancements: Design & Implementation Notes

This document outlines the planned enhancements for the `Composer` module (`src/layout/core/Composer.ts`), moving beyond basic paragraph segmentation to support richer content structures and flexible content processing.

## Goal

Expand the `Composer` to produce a more expressive stream of `ContentUnit`s, supporting inline styles, different block types, and explicit float references, as required by the `task.md` specification.

## Current State (`Composer.ts`)

*   Splits raw text by `\n\n` into simple `Paragraph` objects.
*   `Paragraph` has `id`, `text`, and hardcoded `TextStyle`.
*   Provides `peek()`, `consume()`, `hasMore()`, `prepend()`, `setCursor()` for basic content iteration.

## Desired Enhancements

### 1. Richer `ContentUnit` Types

*   **`ContentUnit` Union Type:**
    ```typescript
    export type ContentUnit = Paragraph | Block | FloatPlaceholder;
    ```
*   **`Paragraph`:** The existing structure, but potentially with `Span`s inside.
    ```typescript
    export interface Paragraph {
        id: string;
        // Text can be a string, or an array of mixed string/span objects
        content: string | (string | SpanContent)[];
        style: TextStyle;
        // NEW: Optional reference to an attached float
        attachedFloatId?: string;
    }
    export interface SpanContent {
        text: string;
        style: Partial<TextStyle>; // Overrides parent paragraph style
        // Add specific inline formatting flags (bold, italic, etc.)
    }
    ```
*   **`Block`:** For non-paragraph block-level elements.
    ```typescript
    export type BlockType = 'heading1' | 'heading2' | 'blockquote' | 'list_item' | 'code_block' | 'empty_space';
    export interface Block {
        id: string;
        type: BlockType;
        content: string; // Or a recursive array of ContentUnits
        style: TextStyle;
        // Other block-specific properties (e.g., indentation level for lists)
    }
    ```
*   **`FloatPlaceholder`:** Represents a float that needs to be placed. This allows the `Composer` to inject float definitions from the content stream.
    ```typescript
    export interface FloatPlaceholder {
        id: string;
        type: 'float-placeholder';
        float: Float; // The actual float definition
        // This unit primarily exists to mark the *approximate* anchor point of a float within the content flow.
        // It will likely be consumed by the Compiler and passed to FloatPlacementEngine.
    }
    ```

### 2. Advanced `prepare(rawContent: string)` Parsing

*   **Input Format:** Decide on a richer input format for `rawContent` beyond plain text.
    *   **Option A: Enhanced Markdown:** Support for basic Markdown syntax (e.g., `## Heading`, `*bold*`, `_italic_`, `[float:image.jpg]{id=f1}`). This requires a simple Markdown parser.
    *   **Option B: JSON/XML Input:** If content is pre-processed, `Composer` could accept structured JSON/XML directly, simplifying its parsing role.
*   **Parsing Logic:**
    *   Identify headings, blockquotes, lists.
    *   Identify inline formatting (`*bold*`, `_italic_`) and create `SpanContent` objects.
    *   Extract float definitions and create `FloatPlaceholder` units.
*   **Error Handling:** Gracefully handle malformed input.

### 3. Composer State Management

*   **Mixed Content Iteration:** `peek()` and `consume()` must return `ContentUnit | null`.
*   **`prepend(units: ContentUnit[])`:** Ensure this method correctly inserts new units (e.g., when a paragraph is split due to overflow, the remaining part is prepended, or when floats are removed/inserted).
*   **Cursor Accuracy:** The `cursor` must accurately reflect the position in the `ContentUnit[]` array, not just `Paragraph[]`.

### 4. Integration with Compiler

*   The `Compiler` will iterate through `composer.getContentFromCursor()` and pass these mixed `ContentUnit`s to the `FlowEngine`.
*   `FloatPlaceholder` units will be extracted by the `Compiler` and managed by the `FloatPlacementEngine`.

## Example Raw Content (Markdown-like)

```markdown
# Chapter One

This is the first paragraph of the chapter. It has *some italic text* and **bold words**.

[float:my-image.jpg]{id=fig1, behavior=right, width=150, height=100}

A second paragraph continues the story. This paragraph also has content that needs to flow nicely.

> This is a blockquote. It might have a different style.

Another paragraph following the blockquote.
```

This would be parsed into a sequence like:
`[Block(Heading1), Paragraph, FloatPlaceholder(fig1), Paragraph, Block(Blockquote), Paragraph]`

---
