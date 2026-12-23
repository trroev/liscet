import type { CourseCreditWithLicense } from "@repo/db/types/CourseCredit"

export const groupCreditsByCourse = (
  credits: readonly CourseCreditWithLicense[],
): ReadonlyMap<string, readonly CourseCreditWithLicense[]> => {
  const creditsByCourse = new Map<string, CourseCreditWithLicense[]>()
  for (const credit of credits) {
    const existing = creditsByCourse.get(credit.courseId) ?? []
    existing.push(credit)
    creditsByCourse.set(credit.courseId, existing)
  }
  return creditsByCourse
}
