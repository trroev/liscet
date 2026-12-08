import { eq } from "drizzle-orm"
import { recreditLicense } from "../evaluation/recredit"
import { licenses, users } from "../schema"
import type { Database } from "../types/Database"
import type { License } from "../types/License"

const SLUG_UNIQUE_INDEX = "users_slug_idx"
const UNIQUE_VIOLATION = "23505"

export type FirstLicense = Readonly<
  Pick<
    License,
    "state" | "licenseType" | "licenseNumber" | "issuedAt" | "expiresAt"
  >
>

export type CompleteOnboardingResult =
  | Readonly<{ status: "ok"; license: License }>
  | Readonly<{ status: "slug-taken" }>

type CompleteOnboardingArgs = Readonly<{
  db: Database
  practitionerId: string
  slug: string
  license: FirstLicense
}>

type PostgresError = Readonly<{
  code?: unknown
  constraint?: unknown
  message?: unknown
  cause?: unknown
}>

/**
 * Whether `error`, or any error in its `cause` chain (Drizzle wraps the
 * driver's), is a unique violation of the slug index.
 */
const isSlugConflict = (error: unknown): boolean => {
  let current: unknown = error
  while (typeof current === "object" && current !== null) {
    const { code, constraint, message, cause } = current as PostgresError
    if (
      code === UNIQUE_VIOLATION &&
      (constraint === SLUG_UNIQUE_INDEX ||
        (typeof message === "string" && message.includes(SLUG_UNIQUE_INDEX)))
    ) {
      return true
    }
    current = cause
  }
  return false
}

/**
 * Set the Practitioner's slug and create their first License, credited, in one
 * transaction. A slug another Practitioner holds returns `slug-taken` with
 * nothing written; any other failure, evaluation included, rolls back and is
 * rethrown.
 */
export const completeOnboarding = async ({
  db,
  practitionerId,
  slug,
  license,
}: CompleteOnboardingArgs): Promise<CompleteOnboardingResult> => {
  try {
    return await db.transaction(async (tx) => {
      const [practitioner] = await tx
        .update(users)
        .set({ slug, updatedAt: new Date() })
        .where(eq(users.id, practitionerId))
        .returning({ id: users.id })
      if (practitioner === undefined) {
        throw new Error(`Practitioner ${practitionerId} not found`)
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
  } catch (error) {
    if (isSlugConflict(error)) {
      return { status: "slug-taken" }
    }
    throw error
  }
}
