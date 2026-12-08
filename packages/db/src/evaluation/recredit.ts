import type { SQL } from "drizzle-orm"
import { asc, eq, inArray } from "drizzle-orm"
import { categoriesFrom } from "../practitioner/categories"
import { forPractitioner } from "../practitioner/for-practitioner"
import {
  courseCredits,
  courseCreditsTexts,
  courses,
  coursesTexts,
  licenses,
} from "../schema"
import type { Course } from "../types/Course"
import type { Database } from "../types/Database"
import type { CreditToPersist } from "./credit-course-for-license"
import { creditCourseForLicense } from "./credit-course-for-license"
import { ruleSetKeyFor } from "./rule-set-key"

/** How many Course Credits a re-credit inserted, rewrote and removed. */
export type ReconcileSummary = Readonly<{
  created: number
  updated: number
  deleted: number
}>

type RecreditArgs = Readonly<{
  /**
   * The transaction of the write that triggered evaluation, so a failure here
   * rolls that write back.
   */
  tx: Database
  /** Stamped on every credit. The reevaluate script shares one per batch. */
  evaluatedAt?: Date
}>

const pairKey = ({
  courseId,
  licenseId,
}: Readonly<{ courseId: string; licenseId: string }>): string =>
  `${courseId}::${licenseId}`

const isCredit = (credit: CreditToPersist | null): credit is CreditToPersist =>
  credit !== null

/**
 * Make the Course Credits matching `scope` exactly `credits`: delete the rows
 * no longer earned, then upsert each current one with its credited
 * categories. Runs sequentially, since statements on one transaction cannot
 * overlap.
 */
const reconcile = async ({
  tx,
  scope,
  credits,
}: Readonly<{
  tx: Database
  scope: SQL
  credits: ReadonlyArray<CreditToPersist>
}>): Promise<ReconcileSummary> => {
  const existing = await tx
    .select({
      courseId: courseCredits.courseId,
      id: courseCredits.id,
      licenseId: courseCredits.licenseId,
    })
    .from(courseCredits)
    .where(scope)
  const existingKeys = new Set(existing.map(pairKey))
  const desiredKeys = new Set(credits.map(pairKey))
  const staleIds = existing
    .filter((row) => !desiredKeys.has(pairKey(row)))
    .map((row) => row.id)

  if (staleIds.length > 0) {
    await tx.delete(courseCredits).where(inArray(courseCredits.id, staleIds))
  }

  for (const { creditedCategories, ...credit } of credits) {
    const [row] = await tx
      .insert(courseCredits)
      .values(credit)
      .onConflictDoUpdate({
        set: { ...credit, updatedAt: new Date() },
        target: [courseCredits.courseId, courseCredits.licenseId],
      })
      .returning({ id: courseCredits.id })
    if (row === undefined) {
      throw new Error("Course Credit upsert returned no row")
    }
    await tx
      .delete(courseCreditsTexts)
      .where(eq(courseCreditsTexts.parentId, row.id))
    if (creditedCategories.length > 0) {
      await tx.insert(courseCreditsTexts).values(
        creditedCategories.map((text, order) => ({
          order: order + 1,
          parentId: row.id,
          path: "creditedCategories",
          text,
        }))
      )
    }
  }

  const created = credits.filter(
    (credit) => !existingKeys.has(pairKey(credit))
  ).length
  return {
    created,
    deleted: staleIds.length,
    updated: credits.length - created,
  }
}

const loadCourse = async ({
  tx,
  courseId,
}: Readonly<{ tx: Database; courseId: string }>): Promise<Course> => {
  const row = await tx.query.courses.findFirst({
    where: eq(courses.id, courseId),
    with: {
      texts: {
        orderBy: [asc(coursesTexts.order)],
        where: eq(coursesTexts.path, "subjectCategories"),
      },
    },
  })
  if (row === undefined) {
    throw new Error(`Course ${courseId} not found for evaluation`)
  }
  const { texts, ...course } = row
  return { ...course, subjectCategories: categoriesFrom(texts) }
}

/**
 * Re-credit one Course across its Practitioner's Active Licenses. Throws on
 * failure, so the caller's transaction rolls back.
 */
export const recreditCourse = async ({
  tx,
  courseId,
  evaluatedAt = new Date(),
}: RecreditArgs &
  Readonly<{ courseId: string }>): Promise<ReconcileSummary> => {
  const course = await loadCourse({ courseId, tx })
  const activeLicenses = await forPractitioner({
    db: tx,
    practitionerId: course.practitionerId,
  }).activeLicenses()
  const credits = activeLicenses
    .map((license) => creditCourseForLicense({ course, evaluatedAt, license }))
    .filter(isCredit)
  return reconcile({
    credits,
    scope: eq(courseCredits.courseId, course.id),
    tx,
  })
}

/**
 * Re-credit one License across all of its Practitioner's Courses. An inactive
 * License, or one with no shipped Rule Set, ends up with no credits. Throws on
 * failure, so the caller's transaction rolls back.
 */
export const recreditLicense = async ({
  tx,
  licenseId,
  evaluatedAt = new Date(),
}: RecreditArgs &
  Readonly<{ licenseId: string }>): Promise<ReconcileSummary> => {
  const [license] = await tx
    .select()
    .from(licenses)
    .where(eq(licenses.id, licenseId))
  if (license === undefined) {
    throw new Error(`License ${licenseId} not found for evaluation`)
  }
  const scope = eq(courseCredits.licenseId, license.id)
  if (license.status !== "active" || ruleSetKeyFor(license) === null) {
    return reconcile({ credits: [], scope, tx })
  }
  const practitionerCourses = await forPractitioner({
    db: tx,
    practitionerId: license.practitionerId,
  }).courses()
  const credits = practitionerCourses
    .map((course) => creditCourseForLicense({ course, evaluatedAt, license }))
    .filter(isCredit)
  return reconcile({ credits, scope, tx })
}
