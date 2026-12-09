import { and, eq } from "drizzle-orm"
import { recreditLicense } from "../evaluation/recredit"
import { licenses } from "../schema"
import type { Database } from "../types/Database"
import type { License } from "../types/License"

export type NewLicense = Readonly<
  Pick<
    License,
    "state" | "licenseType" | "licenseNumber" | "issuedAt" | "expiresAt"
  >
>

export type AddLicenseResult =
  | Readonly<{ status: "ok"; license: License }>
  | Readonly<{ status: "duplicate" }>

type AddLicenseArgs = Readonly<{
  db: Database
  practitionerId: string
  license: NewLicense
}>

/**
 * Add an Active License for the Practitioner and credit their existing
 * Courses to it, in one transaction. A Practitioner who already holds a
 * License with the same state and license type gets `duplicate` with nothing
 * written. If evaluation fails, the insert is rolled back and the error
 * rethrown.
 */
export const addLicense = async ({
  db,
  practitionerId,
  license,
}: AddLicenseArgs): Promise<AddLicenseResult> =>
  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: licenses.id })
      .from(licenses)
      .where(
        and(
          eq(licenses.practitionerId, practitionerId),
          eq(licenses.state, license.state),
          eq(licenses.licenseType, license.licenseType)
        )
      )
      .limit(1)
    if (existing !== undefined) {
      return { status: "duplicate" } as const
    }
    const [created] = await tx
      .insert(licenses)
      .values({ ...license, practitionerId, status: "active" })
      .returning()
    if (created === undefined) {
      throw new Error("License insert returned no row")
    }
    await recreditLicense({ licenseId: created.id, tx })
    return { license: created, status: "ok" } as const
  })
