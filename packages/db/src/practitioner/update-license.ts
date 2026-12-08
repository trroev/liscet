import { and, eq } from "drizzle-orm"
import { recreditLicense } from "../evaluation/recredit"
import { licenses } from "../schema"
import type { Database } from "../types/Database"
import type { License } from "../types/License"
import { isUuid } from "./is-uuid"

export type LicenseChanges = Readonly<
  Pick<License, "expiresAt"> & { renewalCycleMonths: number }
>

type UpdateLicenseArgs = Readonly<{
  db: Database
  practitionerId: string
  licenseId: string
  values: LicenseChanges
}>

/**
 * Update one of the Practitioner's Licenses and re-credit it, in one
 * transaction. Returns `null` when the Practitioner holds no such License. If
 * evaluation fails, the update is rolled back and the error rethrown.
 */
export const updateLicense = async ({
  db,
  practitionerId,
  licenseId,
  values,
}: UpdateLicenseArgs): Promise<License | null> => {
  if (!isUuid(licenseId)) {
    return null
  }
  return await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(licenses)
      .set({ ...values, updatedAt: new Date() })
      .where(
        and(
          eq(licenses.id, licenseId),
          eq(licenses.practitionerId, practitionerId)
        )
      )
      .returning()
    if (updated === undefined) {
      return null
    }
    await recreditLicense({ licenseId: updated.id, tx })
    return updated
  })
}
