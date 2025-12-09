/**
 * Interface for detailed context to be attached to LayoutError or LayoutWarning.
 */
export interface LayoutErrorDetails {
  module?: string; // The module where the error occurred (e.g., "Compiler", "LineBreaker")
  functionName?: string; // The specific function causing the error
  context?: Record<string, any>; // Arbitrary additional context (e.g., { paragraphId: 'p1', frameId: 'f2' })
}

/**
 * Custom Error class for fatal, unrecoverable issues that should halt layout compilation.
 */
export class LayoutError extends Error {
  public name: "LayoutError";
  public module: string;
  public functionName?: string;
  public context?: Record<string, any>;

  constructor(message: string, details: LayoutErrorDetails = {}) {
    super(message);
    this.name = "LayoutError";
    this.module = details.module || "Unknown";
    this.functionName = details.functionName;
    this.context = details.context;

    // Restore prototype chain for correct `instanceof` checks and stack traces
    Object.setPrototypeOf(this, LayoutError.prototype);
  }
}

/**
 * Custom Error class for non-fatal issues (warnings) that allow layout to continue,
 * but should be reported to the developer.
 */
export class LayoutWarning extends Error {
  public name: "LayoutWarning";
  public module: string;
  public functionName?: string;
  public context?: Record<string, any>;

  constructor(message: string, details: LayoutErrorDetails = {}) {
    super(message);
    this.name = "LayoutWarning";
    this.module = details.module || "Unknown";
    this.functionName = details.functionName;
    this.context = details.context;

    // Restore prototype chain
    Object.setPrototypeOf(this, LayoutWarning.prototype);
  }
}

/**
 * Interface for informational messages, useful for debugging and tracing layout decisions.
 */
export interface LayoutInfo {
  module: string;
  functionName?: string;
  message: string;
  context?: Record<string, any>;
  timestamp: Date;
}
