import { LayoutWarning, LayoutErrorDetails, LayoutInfo } from "../types/errors";

/**
 * Centralized reporter for collecting warnings and informational messages
 * generated during the layout process. Fatal errors (LayoutError) are typically
 * thrown directly.
 */
export class DiagnosticsReporter {
  private warnings: LayoutWarning[] = [];
  private infos: LayoutInfo[] = [];

  /**
   * Records a non-fatal warning message.
   * @param message A human-readable message describing the warning.
   * @param details Optional structured details about where/why the warning occurred.
   */
  warn(message: string, details: LayoutErrorDetails = {}): void {
    const warning = new LayoutWarning(message, details);
    this.warnings.push(warning);
    // Log to console for immediate developer feedback during prototype phase
    console.warn(
      `[DPAC Warning][${details.module || "Unknown"}${details.functionName ? `:${details.functionName}` : ""}] ${message}`,
      details.context || "",
    );
  }

  /**
   * Records an informational message, useful for debugging and tracing.
   * @param message A human-readable message describing the information.
   * @param details Optional structured details about the context.
   */
  info(message: string, details: LayoutErrorDetails = {}): void {
    const info: LayoutInfo = {
      message,
      module: details.module || "Unknown",
      functionName: details.functionName,
      context: details.context,
      timestamp: new Date(),
    };
    this.infos.push(info);
    // For prototype, always log info; in production, this might be gated by a debug flag
    // console.log(
    //   `[DPAC Info][${details.module || 'Unknown'}${details.functionName ? `:${details.functionName}` : ''}] ${message}`,
    //   details.context || ''
    // );
  }

  /**
   * Retrieves all collected warning messages.
   * @returns An array of `LayoutWarning` objects.
   */
  getWarnings(): LayoutWarning[] {
    return [...this.warnings];
  }

  /**
   * Retrieves all collected informational messages.
   * @returns An array of `LayoutInfo` objects.
   */
  getInfos(): LayoutInfo[] {
    return [...this.infos];
  }

  /**
   * Clears all collected diagnostics. Should be called before a new compilation.
   */
  clear(): void {
    this.warnings = [];
    this.infos = [];
  }
}
