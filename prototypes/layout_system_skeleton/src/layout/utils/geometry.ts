// src/layout/utils/geometry.ts

import { Rect, Point, LineSegment } from "../types/geometry";

// This file now primarily contains type definitions for geometry.
// Utility functions for geometry-related operations (like intersection checks)
// are placed closer to where they are primarily used, e.g., in features/floats/utils.ts,
// to maintain clear architectural boundaries for features.
// If generic, widely-used geometry functions become necessary outside of specific features,
// they can be added here.

// Exporting types for convenience:
export type { Rect, Point, LineSegment };
