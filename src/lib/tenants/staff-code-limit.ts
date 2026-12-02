/** Limits for staff-code guessing. Pure, so the rule is unit-tested. */
export const STAFF_CODE_LIMITS = {
  /** Failed attempts one person may make for one academy in the window. */
  perUser: 5,
  perUserWindowMs: 15 * 60 * 1000,
  /** Failed attempts across everyone for one academy in the window (stops many-account guessing). */
  perAcademy: 40,
  perAcademyWindowMs: 60 * 60 * 1000,
} as const;

export function staffCodeBlocked(failedByUser: number, failedForAcademy: number): string | null {
  if (failedByUser >= STAFF_CODE_LIMITS.perUser) {
    return "Too many incorrect codes. Please wait 15 minutes and try again, or ask your administrator for the code.";
  }
  if (failedForAcademy >= STAFF_CODE_LIMITS.perAcademy) {
    return "Staff joining is paused for this academy for a short while after many incorrect codes. Please try again later.";
  }
  return null;
}
