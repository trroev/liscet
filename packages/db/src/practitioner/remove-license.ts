import type { Database } from "../types/Database"

import { and, eq } from "drizzle-orm"

import { licenses } from "../schema"
import { isUuid } from "./is-uuid"

/**
 * Remove one of the Practitioner's Licenses; its Course Credits and
 * notification history cascade. Courses belong to the Practitioner, so they
 * stay. Returns `false` when the Practitioner holds no such License.
 */
export const removeLicense = async ({
  db,
  practitionerId,
  licenseId,
}: Readonly<{
  db: Database
  practitionerId: string
  licenseId: string
}>): Promise<boolean> => {
  if (!isUuid(licenseId)) {
    return false
  }
  const deleted = await db
    .delete(licenses)
    .where(
      and(
        eq(licenses.id, licenseId),
        eq(licenses.practitionerId, practitionerId),
      ),
    )
    .returning({ id: licenses.id })
  return deleted.length > 0
}
