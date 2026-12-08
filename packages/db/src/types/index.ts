import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"
import type { courseCredits, courses, licenses, Schema, users } from "../schema"

/**
 * Any Drizzle handle over the full schema: the shared `pg` client, a PGlite
 * test database, or a transaction opened on either.
 */
export type Database = PgDatabase<PgQueryResultHKT, Schema>

/** The Payload `users` mirror row. The BetterAuth `user` becomes it in phase 6. */
export type Practitioner = typeof users.$inferSelect

export type License = typeof licenses.$inferSelect

export type Course = typeof courses.$inferSelect & {
  readonly subjectCategories: Array<string>
}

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

/**
 * Outcome of resolving a Practitioner's certificate for one Course. A Course
 * the Practitioner does not own collapses to `not-found`, so the ownership
 * boundary is indistinguishable from absence.
 */
export type CertificateResult =
  | { readonly status: "ok"; readonly blobPathname: string }
  | { readonly status: "no-certificate" }
  | { readonly status: "not-found" }
