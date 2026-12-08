import { sql } from "drizzle-orm"
import { notificationLog } from "../schema"
import type { Database } from "../types/Database"
import type { NotificationType } from "./notification-reads"

/**
 * Log a sent notification. `sentForDate` is the `YYYY-MM-DD` calendar date in
 * the License's timezone; Postgres casts it exactly as `notificationLogged`
 * does, so the two always agree on the day.
 */
export const recordNotification = async ({
  db,
  practitionerId,
  licenseId,
  notificationType,
  sentAt,
  sentForDate,
}: Readonly<{
  db: Database
  practitionerId: string
  licenseId: string
  notificationType: NotificationType
  sentAt: Date
  sentForDate: string
}>): Promise<void> => {
  await db.insert(notificationLog).values({
    licenseId,
    notificationType,
    practitionerId,
    sentAt,
    sentForDate: sql`${sentForDate}::timestamptz`,
  })
}
