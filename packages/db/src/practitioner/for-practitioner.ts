import { and, asc, desc, eq, inArray } from "drizzle-orm"
import {
  courseCredits,
  courseCreditsTexts,
  courses,
  coursesTexts,
  licenses,
} from "../schema"
import type { CertificateResult } from "../types/CertificateResult"
import type { Course } from "../types/Course"
import type {
  CourseCredit,
  CourseCreditWithLicense,
} from "../types/CourseCredit"
import type { Database } from "../types/Database"
import type { License } from "../types/License"
import { categoriesFrom } from "./categories"
import { isUuid } from "./is-uuid"

const creditedCategoryTexts = {
  orderBy: [asc(courseCreditsTexts.order)],
  where: eq(courseCreditsTexts.path, "creditedCategories"),
}

const withCreditedCategories = <
  TRow extends Readonly<{ texts: Parameters<typeof categoriesFrom>[0] }>,
>({
  texts,
  ...credit
}: TRow): Omit<TRow, "texts"> & { creditedCategories: Array<string> } => ({
  ...credit,
  creditedCategories: categoriesFrom(texts),
})

type ForPractitionerArgs = Readonly<{
  db: Database
  practitionerId: string
}>

export type PractitionerData = Readonly<{
  activeLicenses: () => Promise<Array<License>>
  licenses: () => Promise<Array<License>>
  courses: () => Promise<Array<Course>>
  creditsForLicense: (licenseId: string) => Promise<Array<CourseCredit>>
  creditsForCourses: (
    courseIds: ReadonlyArray<string>
  ) => Promise<Array<CourseCreditWithLicense>>
  certificateFor: (courseId: string) => Promise<CertificateResult>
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
  const ownCourseIds = (courseIds: ReadonlyArray<string>) =>
    db
      .select({ id: courses.id })
      .from(courses)
      .where(
        and(
          inArray(courses.id, [...courseIds]),
          eq(courses.practitionerId, practitionerId)
        )
      )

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
          texts: creditedCategoryTexts,
        },
      })
      return rows.map(withCreditedCategories)
    },

    creditsForCourses: async (courseIds) => {
      if (courseIds.length === 0) {
        return []
      }
      const rows = await db.query.courseCredits.findMany({
        where: inArray(courseCredits.courseId, ownCourseIds(courseIds)),
        with: {
          license: {
            columns: {
              id: true,
              licenseNumber: true,
              licenseType: true,
              state: true,
            },
          },
          texts: creditedCategoryTexts,
        },
      })
      return rows.map(withCreditedCategories)
    },

    certificateFor: async (courseId) => {
      if (!isUuid(courseId)) {
        return { status: "not-found" }
      }
      const course = await db.query.courses.findFirst({
        columns: { certificateId: true },
        where: and(
          eq(courses.id, courseId),
          eq(courses.practitionerId, practitionerId)
        ),
        with: { certificate: { columns: { blobPathname: true } } },
      })
      if (course === undefined) {
        return { status: "not-found" }
      }
      if (course.certificateId === null) {
        return { status: "no-certificate" }
      }
      const blobPathname = course.certificate?.blobPathname
      return blobPathname
        ? { blobPathname, status: "ok" }
        : { status: "not-found" }
    },
  }
}
