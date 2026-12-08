import type { courseCredits } from "../../schema"
import type { License } from "../License"

export type CourseCredit = typeof courseCredits.$inferSelect & {
  readonly creditedCategories: Array<string>
}

/** The License fields a Course Credit is labelled with. */
export type CreditedLicense = Pick<
  License,
  "id" | "state" | "licenseType" | "licenseNumber"
>

export type CourseCreditWithLicense = CourseCredit & {
  readonly license: CreditedLicense
}
