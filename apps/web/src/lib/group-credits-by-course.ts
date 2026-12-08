import type { CourseCreditWithLicense } from "@repo/db/types/CourseCredit"

/** Indexes Course Credits by the Course they were earned from. */
export const groupCreditsByCourse = (
  credits: ReadonlyArray<CourseCreditWithLicense>
): ReadonlyMap<string, ReadonlyArray<CourseCreditWithLicense>> => {
  const creditsByCourse = new Map<string, Array<CourseCreditWithLicense>>()
  for (const credit of credits) {
    const existing = creditsByCourse.get(credit.courseId) ?? []
    existing.push(credit)
    creditsByCourse.set(credit.courseId, existing)
  }
  return creditsByCourse
}
