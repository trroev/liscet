import type { Database } from "../types/Database"
import type { NotificationType } from "./notification-reads"

import { notificationLog } from "../schema"

/**
 * Log a sent notification. `sentForDate` is the `YYYY-MM-DD` calendar date in
 * the License's timezone.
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
    sentForDate,
  })
}
