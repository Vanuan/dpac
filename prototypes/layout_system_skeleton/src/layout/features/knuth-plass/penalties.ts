/**
 * Houses functions for calculating badness, penalties (hyphenation, consecutive bad breaks, etc.), and demerits.
 *   **Stretch/Shrink Ratio:**
 *   `r = (actual_width - target_width) / total_stretch_or_shrink_potential`
 *   Badness typically `r^3` or `r^2`.
 *   **Hyphenation:**
 *   Penalties for lines ending with hyphens (especially consecutive ones).
 *   Penalties for starting a line with a hyphen.
 *   **Consecutive Bad Lines:** Penalties for multiple lines in a row with high badness or similar justification issues ("rivers").
 *   **User Preferences:
 *   Potentially expose parameters for `tolerance` (how much stretch/shrink is allowed before infinity badness).
 */

// Functions for calculating badness and penalties
export function calculateBadness(
  lineLength: number,
  targetLength: number,
  tolerance: number,
): number {
  const ratio = (lineLength - targetLength) / targetLength;
  if (ratio < -1) return Infinity; // Underfull line
  if (ratio > tolerance) return Infinity; // Overfull line beyond tolerance
  return Math.pow(ratio, 3); // Example badness calculation
}

export function getPenaltyForBreak(
  prevLineEndsWithHyphen: boolean,
  currentBreakIsHyphen: boolean,
  isEndOfParagraph: boolean,
): number {
  let penalty = 0;
  if (isEndOfParagraph) penalty += 0; // No penalty for end of para
  if (prevLineEndsWithHyphen && currentBreakIsHyphen) penalty += 3000; // Discourage consecutive hyphens
  // Add more penalty rules
  return penalty;
}
