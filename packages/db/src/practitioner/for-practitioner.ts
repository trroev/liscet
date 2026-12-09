import { and, asc, desc, eq, inArray } from "drizzle-orm"
import { courseCredits, courses, licenses } from "../schema"
import type { CertificateResult } from "../types/CertificateResult"
import type { Course } from "../types/Course"
import type {
  CourseCredit,
  CourseCreditWithLicense,
} from "../types/CourseCredit"
import type { CourseSuggestions } from "../types/CourseSuggestions"
import type { Database } from "../types/Database"
import type { License } from "../types/License"
import { isUuid } from "./is-uuid"
import { toCourseSuggestions } from "./to-course-suggestions"

type ForPractitionerArgs = Readonly<{
  db: Database
  practitionerId: string
}>

export type PractitionerData = Readonly<{
  activeLicenses: () => Promise<Array<License>>
  licenses: () => Promise<Array<License>>
  courses: () => Promise<Array<Course>>
  /** One of the Practitioner's Courses, or `null` when they hold no such Course. */
  course: (courseId: string) => Promise<Course | null>
  courseSuggestions: () => Promise<CourseSuggestions>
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

    courses: () =>
      db
        .select()
        .from(courses)
        .where(eq(courses.practitionerId, practitionerId))
        .orderBy(desc(courses.completedAt)),

    course: async (courseId) => {
      if (!isUuid(courseId)) {
        return null
      }
      const [course] = await db
        .select()
        .from(courses)
        .where(
          and(
            eq(courses.id, courseId),
            eq(courses.practitionerId, practitionerId)
          )
        )
        .limit(1)
      return course ?? null
    },

    courseSuggestions: async () =>
      toCourseSuggestions(
        await db
          .select({ provider: courses.provider, title: courses.title })
          .from(courses)
          .where(eq(courses.practitionerId, practitionerId))
          .orderBy(desc(courses.completedAt), desc(courses.createdAt))
      ),

    creditsForLicense: (licenseId) =>
      db
        .select()
        .from(courseCredits)
        .where(inArray(courseCredits.licenseId, ownLicenseIds([licenseId]))),

    creditsForCourses: async (courseIds) => {
      if (courseIds.length === 0) {
        return []
      }
      return await db.query.courseCredits.findMany({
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
        },
      })
    },

    certificateFor: async (courseId) => {
      if (!isUuid(courseId)) {
        return { status: "not-found" }
      }
      const [course] = await db
        .select({ blobPathname: courses.certificateBlobPathname })
        .from(courses)
        .where(
          and(
            eq(courses.id, courseId),
            eq(courses.practitionerId, practitionerId)
          )
        )
        .limit(1)
      if (course === undefined) {
        return { status: "not-found" }
      }
      return course.blobPathname === null
        ? { status: "no-certificate" }
        : { blobPathname: course.blobPathname, status: "ok" }
    },
  }
}
