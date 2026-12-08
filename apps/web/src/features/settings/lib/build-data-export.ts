import "server-only"

import { db } from "@repo/db/client"
import { forPractitioner } from "@repo/db/practitioner"
import type { Course } from "@repo/db/types/Course"
import type { CourseCreditWithLicense } from "@repo/db/types/CourseCredit"
import type { License } from "@repo/db/types/License"
import type { Practitioner } from "@repo/db/types/Practitioner"

type ExportedCourseCredit = Readonly<{
  licenseId: string
  creditedCeHours: number
  creditedSubjectCategories: Array<string>
  approvingBody: string | null
  ruleSetKey: string
  ruleSetVersion: number
  evaluatedAt: string
}>

type ExportedCourse = Readonly<{
  id: string
  title: string
  provider: string | null
  completedOn: string
  ceHours: number
  format: Course["format"]
  subjectCategories: Array<string>
  hasCertificate: boolean
  courseCredits: ReadonlyArray<ExportedCourseCredit>
}>

type ExportedLicense = Readonly<{
  id: string
  state: License["state"]
  licenseType: string
  licenseNumber: string
  status: License["status"]
  issuedOn: string
  expiresOn: string
  reactivatedOn: string | null
  telehealthRegistration: {
    registrationNumber: string | null
    expiresOn: string | null
  } | null
}>

/**
 * A Practitioner's full data export, named in glossary terms. Calendar dates
 * are `YYYY-MM-DD`; `exportedAt` and `evaluatedAt` are ISO timestamps.
 */
export type DataExport = Readonly<{
  exportedAt: string
  practitioner: {
    name: string | null
    email: string
    slug: string | null
    timezone: string | null
  }
  licenses: ReadonlyArray<ExportedLicense>
  courses: ReadonlyArray<ExportedCourse>
}>

type ExportedPractitioner = Pick<
  Practitioner,
  "id" | "email" | "displayName" | "slug" | "timezone"
>

const toCalendarDate = (date: Date): string => date.toISOString().slice(0, 10)

const toExportedLicense = (license: License): ExportedLicense => ({
  expiresOn: toCalendarDate(license.expiresAt),
  id: license.id,
  issuedOn: toCalendarDate(license.issuedAt),
  licenseNumber: license.licenseNumber,
  licenseType: license.licenseType,
  reactivatedOn: license.reactivationDate
    ? toCalendarDate(license.reactivationDate)
    : null,
  state: license.state,
  status: license.status,
  telehealthRegistration: license.coTelehealthRegistrationIsRegistered
    ? {
        expiresOn: license.coTelehealthRegistrationExpiresAt
          ? toCalendarDate(license.coTelehealthRegistrationExpiresAt)
          : null,
        registrationNumber: license.coTelehealthRegistrationRegistrationNumber,
      }
    : null,
})

const toExportedCourseCredit = (
  credit: CourseCreditWithLicense
): ExportedCourseCredit => ({
  approvingBody: credit.approvingBody,
  creditedCeHours: credit.creditedHours,
  creditedSubjectCategories: credit.creditedCategories,
  evaluatedAt: credit.evaluatedAt.toISOString(),
  licenseId: credit.licenseId,
  ruleSetKey: credit.ruleSetKey,
  ruleSetVersion: credit.ruleSetVersion,
})

const toExportedCourse = ({
  course,
  credits,
}: Readonly<{
  course: Course
  credits: ReadonlyArray<CourseCreditWithLicense>
}>): ExportedCourse => ({
  ceHours: course.hours,
  completedOn: toCalendarDate(course.completedAt),
  courseCredits: credits.map(toExportedCourseCredit),
  format: course.format,
  hasCertificate: course.certificateId !== null,
  id: course.id,
  provider: course.provider,
  subjectCategories: course.subjectCategories,
  title: course.title,
})

/** Builds the Practitioner's full data export from their own records. */
export const buildDataExport = async ({
  practitioner,
}: Readonly<{ practitioner: ExportedPractitioner }>): Promise<DataExport> => {
  const data = forPractitioner({ db, practitionerId: practitioner.id })

  const [licenses, courses] = await Promise.all([
    data.licenses(),
    data.courses(),
  ])
  const credits = await data.creditsForCourses(
    courses.map((course) => course.id)
  )

  const creditsByCourse = new Map<string, Array<CourseCreditWithLicense>>()
  for (const credit of credits) {
    const existing = creditsByCourse.get(credit.courseId) ?? []
    existing.push(credit)
    creditsByCourse.set(credit.courseId, existing)
  }

  return {
    courses: courses.map((course) =>
      toExportedCourse({
        course,
        credits: creditsByCourse.get(course.id) ?? [],
      })
    ),
    exportedAt: new Date().toISOString(),
    licenses: licenses.map(toExportedLicense),
    practitioner: {
      email: practitioner.email,
      name: practitioner.displayName,
      slug: practitioner.slug,
      timezone: practitioner.timezone,
    },
  }
}
