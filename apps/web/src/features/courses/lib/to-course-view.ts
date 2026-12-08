import type { Course } from "@repo/db/types/Course"
import type { CourseCreditWithLicense } from "@repo/db/types/CourseCredit"
import type { CourseCreditView, CourseView } from "./types"

const toCourseCreditView = ({
  creditedCategories,
  creditedHours,
  id,
  license,
}: CourseCreditWithLicense): CourseCreditView => ({
  creditedCategories,
  creditedHours,
  id,
  licenseLabel: `${license.state} ${license.licenseType}`,
  licenseNumber: license.licenseNumber,
})

export const toCourseView = ({
  course,
  credits,
}: Readonly<{
  course: Course
  credits: ReadonlyArray<CourseCreditWithLicense>
}>): CourseView => ({
  completedAt: course.completedAt.toISOString(),
  credits: credits.map(toCourseCreditView),
  format: course.format,
  hasCertificate: course.certificateBlobPathname !== null,
  hours: course.hours,
  id: course.id,
  provider: course.provider,
  subjectCategories: course.subjectCategories,
  title: course.title,
})
