/**
 * Fallback renewal cycle length applied when a License row leaves
 * `renewalCycleMonths` unset. Mirrors `@repo/db/evaluation`'s default until the
 * evaluation hooks move there (#159).
 */
export const DEFAULT_RENEWAL_CYCLE_MONTHS = 24
