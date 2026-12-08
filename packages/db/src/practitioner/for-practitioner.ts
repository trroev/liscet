import { and, asc, desc, eq, inArray } from "drizzle-orm"
import {
  courseCredits,
  courseCreditsTexts,
  courses,
  coursesTexts,
  licenses,
} from "../schema"
import type { Course, CourseCredit, Database, License } from "../types"
import { categoriesFrom } from "./categories"

type ForPractitionerArgs = Readonly<{
  db: Database
  practitionerId: string
}>

export type PractitionerData = Readonly<{
  activeLicenses: () => Promise<Array<License>>
  licenses: () => Promise<Array<License>>
  courses: () => Promise<Array<Course>>
  creditsForLicense: (licenseId: string) => Promise<Array<CourseCredit>>
}>

/**
 * The single seam for reading a Practitioner's own records. Every query is
 * scoped by `practitionerId` here, so callers can never read another
 * Practitioner's rows.
 */
export const forPractitioner = ({
  db,
  practitionerId,
}: ForPractitionerArgs): PractitionerData => {
  const ownLicenseIds = (licenseIds: ReadonlyArray<string>) =>
    db
      .select({ id: licenses.id })
      .from(licenses)
      .where(
        and(
          inArray(licenses.id, [...licenseIds]),
          eq(licenses.practitionerId, practitionerId)
        )
      )

  return {
    activeLicenses: () =>
      db
        .select()
        .from(licenses)
        .where(
          and(
            eq(licenses.practitionerId, practitionerId),
            eq(licenses.status, "active")
          )
        )
        .orderBy(asc(licenses.expiresAt)),

    licenses: () =>
      db
        .select()
        .from(licenses)
        .where(eq(licenses.practitionerId, practitionerId))
        .orderBy(asc(licenses.expiresAt)),

    courses: async () => {
      const rows = await db.query.courses.findMany({
        orderBy: [desc(courses.completedAt)],
        where: eq(courses.practitionerId, practitionerId),
        with: {
          texts: {
            orderBy: [asc(coursesTexts.order)],
            where: eq(coursesTexts.path, "subjectCategories"),
          },
        },
      })
      return rows.map(({ texts, ...course }) => ({
        ...course,
        subjectCategories: categoriesFrom(texts),
      }))
    },

    creditsForLicense: async (licenseId) => {
      const rows = await db.query.courseCredits.findMany({
        where: inArray(courseCredits.licenseId, ownLicenseIds([licenseId])),
        with: {
          texts: {
            orderBy: [asc(courseCreditsTexts.order)],
            where: eq(courseCreditsTexts.path, "creditedCategories"),
          },
        },
      })
      return rows.map(({ texts, ...credit }) => ({
        ...credit,
        creditedCategories: categoriesFrom(texts),
      }))
    },
  }
}
