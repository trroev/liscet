export const HARD_DELETE_AFTER_DAYS = 30

/**
 * The date the account will be hard-deleted by the daily cron (#36):
 * `deletedAt` plus the 30-day grace period.
 */
export const getScheduledHardDeleteDate = ({
  deletedAt,
}: {
  readonly deletedAt: Date
}): Date => {
  const scheduledFor = new Date(deletedAt)
  scheduledFor.setUTCDate(scheduledFor.getUTCDate() + HARD_DELETE_AFTER_DAYS)
  return scheduledFor
}

/**
 * The latest `deletedAt` whose grace period has run out at `now`: the inverse
 * of {@link getScheduledHardDeleteDate}, so the cron purges a Practitioner on the
 * date its deletion banner shows.
 */
export const getHardDeleteCutoff = ({ now }: { readonly now: Date }): Date => {
  const cutoff = new Date(now)
  cutoff.setUTCDate(cutoff.getUTCDate() - HARD_DELETE_AFTER_DAYS)
  return cutoff
}
