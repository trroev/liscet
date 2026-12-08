import { and, asc, eq, gt, inArray, isNotNull, lte } from "drizzle-orm"
import { courses, user } from "../schema"
import type { Database } from "../types/Database"

export type PractitionerDueForPurge = {
  readonly practitionerId: string
  readonly certificatePathnames: ReadonlyArray<string>
}

/**
 * One page of Practitioners whose soft-delete mark is at or before `cutoff`,
 * each with the certificate blob pathnames of their Courses. Pages are keyed
 * on id (pass the last id of the previous page as `after`), so rows purged
 * between pages never shift the next one. Cross-Practitioner: it feeds the
 * Practitioner purge cron, which acts for the system.
 */
export const practitionersDueForPurge = async ({
  db,
  cutoff,
  limit,
  after,
}: Readonly<{
  db: Database
  cutoff: Date
  limit: number
  after?: string
}>): Promise<Array<PractitionerDueForPurge>> => {
  const practitioners = await db
    .select({ id: user.id })
    .from(user)
    .where(
      and(
        lte(user.deletedAt, cutoff),
        after === undefined ? undefined : gt(user.id, after)
      )
    )
    .orderBy(asc(user.id))
    .limit(limit)

  if (practitioners.length === 0) {
    return []
  }

  const certificates = await db
    .select({
      pathname: courses.certificateBlobPathname,
      practitionerId: courses.practitionerId,
    })
    .from(courses)
    .where(
      and(
        inArray(
          courses.practitionerId,
          practitioners.map(({ id }) => id)
        ),
        isNotNull(courses.certificateBlobPathname)
      )
    )

  return practitioners.map(({ id }) => ({
    certificatePathnames: certificates.flatMap(
      ({ pathname, practitionerId }) =>
        practitionerId === id && pathname !== null ? [pathname] : []
    ),
    practitionerId: id,
  }))
}

/**
 * Hard-delete a Practitioner whose soft-delete mark is still at or before
 * `cutoff`; every domain row cascades. Returns `false`, deleting nothing, when
 * the Practitioner cancelled deletion or is inside the grace period. Delete
 * their certificate blobs first: the cascade cannot.
 */
export const purgePractitioner = async ({
  db,
  cutoff,
  practitionerId,
}: Readonly<{
  db: Database
  cutoff: Date
  practitionerId: string
}>): Promise<boolean> => {
  const deleted = await db
    .delete(user)
    .where(and(eq(user.id, practitionerId), lte(user.deletedAt, cutoff)))
    .returning({ id: user.id })
  return deleted.length > 0
}
