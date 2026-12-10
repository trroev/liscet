import { and, asc, eq } from "drizzle-orm"
import { licenses, notificationLog } from "../schema"
import type { Database } from "../types/Database"
import type { License } from "../types/License"
import type { Practitioner } from "../types/Practitioner"

export type LicenseWithPractitioner = License & {
  readonly practitioner: Practitioner
}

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
          : eq(notificationLog.sentForDate, sentForDate)
      )
    )
    .limit(1)
  return row !== undefined
}
