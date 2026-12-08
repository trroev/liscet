import { and, asc, eq, sql } from "drizzle-orm"
import { licenses, notificationLog } from "../schema"
import type { Database } from "../types/Database"
import type { License } from "../types/License"
import type { Practitioner } from "../types/Practitioner"

export type LicenseWithPractitioner = License & {
  readonly practitioner: Practitioner
}

/**
 * One page of every Active License, across all Practitioners, with its
 * Practitioner joined. The only cross-Practitioner read: it feeds the
 * notification cron, which acts for the system rather than a Practitioner.
 */
export const activeLicensesWithPractitioner = ({
  db,
  limit,
  offset,
}: Readonly<{
  db: Database
  limit: number
  offset: number
}>): Promise<Array<LicenseWithPractitioner>> =>
  db.query.licenses.findMany({
    limit,
    offset,
    orderBy: [asc(licenses.id)],
    where: eq(licenses.status, "active"),
    with: { practitioner: true },
  })

export type NotificationType =
  (typeof notificationLog.$inferSelect)["notificationType"]

/**
 * Whether a notification was already logged for a Practitioner's License. With
 * `sentForDate` (a `YYYY-MM-DD` calendar date) it matches that day only. The
 * date is cast by Postgres, exactly as `recordNotification`'s write of the same
 * string is, so the match holds whatever the session timezone.
 */
export const notificationLogged = async ({
  db,
  practitionerId,
  licenseId,
  notificationType,
  sentForDate,
}: Readonly<{
  db: Database
  practitionerId: string
  licenseId: string
  notificationType: NotificationType
  sentForDate?: string
}>): Promise<boolean> => {
  const [row] = await db
    .select({ id: notificationLog.id })
    .from(notificationLog)
    .where(
      and(
        eq(notificationLog.practitionerId, practitionerId),
        eq(notificationLog.licenseId, licenseId),
        eq(notificationLog.notificationType, notificationType),
        sentForDate === undefined
          ? undefined
          : eq(notificationLog.sentForDate, sql`${sentForDate}::timestamptz`)
      )
    )
    .limit(1)
  return row !== undefined
}
