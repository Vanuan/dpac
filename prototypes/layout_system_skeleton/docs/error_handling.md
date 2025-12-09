## Requirements for Comprehensive Error Handling (Task 1.1)

### A. Error Classification & Severity

1.  **`LayoutError` (Fatal):** For unrecoverable problems that prevent the layout from proceeding correctly.
    *   **Examples:** Invalid `Frame` geometry, content unit cannot fit any frame even after trying all options, `Compiler` exceeding `MAX_PAGES` (infinite loop detected), critical internal algorithm failure (e.g., `Knuth-Plass` unable to find *any* valid break).
    *   **Action:** Should typically `throw` a custom `LayoutError` instance, halting the `Compiler`'s execution.
2.  **`LayoutWarning` (Recoverable/Informational):** For issues that allow layout to continue, but might indicate sub-optimal results or content problems.
    *   **Examples:** Overfull or underfull lines (beyond acceptable tolerance) from `LineBreaker`, an `Float` cannot be placed on the page, `TextShaper` encountering an unsupported character, minor parsing issues in `Composer`, a single word wider than the available line segment (forced break).
    *   **Action:** Should be *logged* and *collected* by a centralized `DiagnosticsReporter`, allowing the `Compiler` to finish and report all warnings.
3.  **`LayoutInfo` (Diagnostic/Debugging):** For messages tracing layout decisions, module interactions, or performance metrics.
    *   **Examples:** "Paragraph X laid out into Frame Y," "Float Z placed at (x,y)," "Page N completed in M ms."
    *   **Action:** Should be logged to `console.log` or a debug stream, configurable for verbosity.

### B. Mechanism & Propagation

1.  **Custom Error Classes:**
    *   Define `LayoutError` and `LayoutWarning` classes that extend `Error`.
    *   These classes must store structured information: `message: string`, `module: string`, `functionName: string`, `details?: Record<string, any>` (e.g., `paragraphId`, `frameId`, `pageNumber`, `yOffset`, `inputContent`).
    *   `LayoutError` instances should include a `stack` trace.
2.  **Centralized Diagnostics Reporter:**
    *   Implement a `DiagnosticsReporter` class (or singleton) that collects `LayoutWarning` and `LayoutInfo` messages.
    *   An instance of this reporter should be passed down to relevant modules during the compilation process (e.g., to `FlowEngine`, `LineBreaker`, `FloatPlacementEngine`).
    *   Modules should `reporter.warn(...)` or `reporter.info(...)` when issues or significant events occur.
3.  **Error Propagation:**
    *   **`LayoutError`:** Modules should `throw new LayoutError(...)` directly. The `Compiler` (as the top-level orchestrator) will wrap its core layout loop in a `try...catch` block to gracefully handle and report these fatal errors.
    *   **`LayoutWarning` / `LayoutInfo`:** Modules should use the injected `DiagnosticsReporter` instance to log these messages.
4.  **`Compiler` as Aggregator:** The `Compiler` will orchestrate the `DiagnosticsReporter`, providing it to sub-modules and ultimately collecting its output.

### C. Information & Reporting

1.  **Structured Diagnostics Report:**
    *   The `Compiler.layoutDocument()` method will return a comprehensive result object, e.g., `{ pages: Page[], diagnostics: { errors: LayoutError[], warnings: LayoutWarning[], infos: LayoutInfo[] } }`. (Note: `errors` here would be collected if the Compiler decided to `catch` and *collect* certain types of fatal errors, or it might just re-throw, depending on how "recovery" is defined for prototype-level fatal errors. For now, `throw` is preferred for fatals).
    *   Initially, the `errors` array in the return object might be empty as `LayoutError`s will halt execution directly. We'll capture them at the top level in `App.tsx`.
2.  **Console Logging:** All `LayoutError`s, `LayoutWarning`s, and `LayoutInfo`s should be output to `console.error`, `console.warn`, and `console.log` respectively during development. This should be configurable (e.g., via environment variables or a debug flag) for different verbosity levels.
3.  **UI Debugging (`App.tsx`):**
    *   The `App.tsx` should be updated to display the `diagnostics` report returned by the `Compiler`.
    *   This could be a collapsible panel or a dedicated section showing a list of warnings and info messages, with clickable details.
    *   Fatal `LayoutError`s caught at the `App.tsx` level should be prominently displayed (e.g., an overlay).

### D. Recovery & Fallback Strategies (for Prototype)

1.  **"Content Cannot Fit" (LineBreaker/FlowEngine):**
    *   If a single word is too wide for any `LineSegment` in a frame, `LineBreaker` will attempt to force a break (if possible) or place it as an "overfull" line and issue a `LayoutWarning`.
    *   If an entire paragraph cannot be placed *at all* within the remaining space of any frame on a page, the `FlowEngine` will mark it as overflow. If this overflow persists without progress across pages (detected by `Compiler`), it should trigger a `LayoutError` (infinite loop).
2.  **"Unplaceable Floats" (FloatPlacementEngine):**
    *   If `FloatPlacementEngine` reaches `MAX_FLOAT_ITERATIONS` without resolving a float's position or finds it impossible to place a float without collision or violating constraints, it should mark that float as "unplaced" and issue a `LayoutWarning`. The unplaced float will not be rendered.
3.  **"Too Many Pages" (Compiler):**
    *   Implement a `MAX_PAGES` constant in the `Compiler`. If the layout process generates more pages than this limit, it should `throw new LayoutError('Infinite layout loop detected...')`.
