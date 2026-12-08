import { eq, inArray, or } from "drizzle-orm"
import {
  courseCredits,
  courses,
  licenses,
  notificationLog,
  users,
} from "../schema"
import type { Database } from "../types/Database"

/**
 * The profile a BetterAuth identity carries onto its Practitioner. An
 * `imageUrl` of `undefined` leaves the stored value intact; `null` clears it.
 */
export type PractitionerProfile = Readonly<{
  displayName: string
  email: string
  imageUrl?: string | null
}>

type IdentityArgs = Readonly<{
  db: Database
  betterAuthId: string
  profile: PractitionerProfile
}>

/**
 * Create the Practitioner for a new BetterAuth identity, or link the existing
 * Practitioner with the same email to it.
 */
export const linkPractitioner = async ({
  db,
  betterAuthId,
  profile,
}: IdentityArgs): Promise<void> => {
  await db
    .insert(users)
    .values({ ...profile, betterAuthId })
    .onConflictDoUpdate({
      target: users.email,
      set: { ...profile, betterAuthId, updatedAt: new Date() },
    })
}

/**
 * Refresh the profile of the Practitioner linked to a BetterAuth identity,
 * keyed by its id since the email may be what changed. An identity with no
 * linked Practitioner yet is linked as on create.
 */
export const updatePractitioner = async ({
  db,
  betterAuthId,
  profile,
}: IdentityArgs): Promise<void> => {
  const updated = await db
    .update(users)
    .set({ ...profile, updatedAt: new Date() })
    .where(eq(users.betterAuthId, betterAuthId))
    .returning({ id: users.id })
  if (updated.length === 0) {
    await linkPractitioner({ betterAuthId, db, profile })
  }
}

/**
 * Delete the Practitioner linked to a BetterAuth identity together with
 * everything they own, in one transaction. The domain FKs are `ON DELETE SET
 * NULL` on `NOT NULL` columns, so dependants are deleted explicitly, children
 * first: Course Credits and notifications, then Licenses and Courses.
 */
export const deletePractitioner = async ({
  db,
  betterAuthId,
}: Readonly<{ db: Database; betterAuthId: string }>): Promise<void> => {
  await db.transaction(async (tx) => {
    const [practitioner] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.betterAuthId, betterAuthId))
      .limit(1)
    if (practitioner === undefined) {
      return
    }
    const ownedLicenseIds = tx
      .select({ id: licenses.id })
      .from(licenses)
      .where(eq(licenses.practitionerId, practitioner.id))
    const ownedCourseIds = tx
      .select({ id: courses.id })
      .from(courses)
      .where(eq(courses.practitionerId, practitioner.id))
    await tx
      .delete(courseCredits)
      .where(
        or(
          inArray(courseCredits.licenseId, ownedLicenseIds),
          inArray(courseCredits.courseId, ownedCourseIds)
        )
      )
    await tx
      .delete(notificationLog)
      .where(eq(notificationLog.practitionerId, practitioner.id))
    await tx
      .delete(licenses)
      .where(eq(licenses.practitionerId, practitioner.id))
    await tx.delete(courses).where(eq(courses.practitionerId, practitioner.id))
    await tx.delete(users).where(eq(users.id, practitioner.id))
  })
}
