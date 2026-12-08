import { recreditLicense } from "@repo/db/evaluation"
import { logCourse } from "@repo/db/practitioner"
import { courses, licenses, users } from "@repo/db/schema"
import type { Database } from "@repo/db/types/Database"
import { assertSeedable } from "@repo/db-seed/assertSeedable"
import { SEED_PRACTITIONERS } from "@repo/db-seed/fixtures"
import type {
  SeedAuth,
  SeedCourse,
  SeedLicense,
  SeedPractitioner,
  SeedSummary,
  SeedTarget,
} from "@repo/db-seed/types"
import { createLogger } from "@repo/logger"
import { and, eq } from "drizzle-orm"

const log = createLogger({ name: "db-seed" })

type SeedArgs = Readonly<{
  db: Database
  auth: SeedAuth
  target: SeedTarget
}>

type EnsurePractitionerResult = Readonly<{
  practitionerId: string
  created: boolean
}>

const practitionerIdByEmail = async ({
  db,
  email,
}: Readonly<{ db: Database; email: string }>): Promise<string | null> => {
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)
  return row?.id ?? null
}

/**
 * Find the fixture's Practitioner by email, or sign them up. `signUpEmail`
 * awaits BetterAuth's `user.create.after` hook, which mirrors the identity into
 * `users`, so the row exists once it resolves.
 */
const ensurePractitioner = async ({
  db,
  auth,
  practitioner,
}: Readonly<{
  db: Database
  auth: SeedAuth
  practitioner: SeedPractitioner
}>): Promise<EnsurePractitionerResult> => {
  const existingId = await practitionerIdByEmail({
    db,
    email: practitioner.email,
  })
  if (existingId !== null) {
    return { created: false, practitionerId: existingId }
  }

  await auth.api.signUpEmail({
    body: {
      email: practitioner.email,
      name: practitioner.displayName,
      password: practitioner.password,
    },
  })

  const practitionerId = await practitionerIdByEmail({
    db,
    email: practitioner.email,
  })
  if (practitionerId === null) {
    throw new Error(
      `BetterAuth sign-up for ${practitioner.email} did not create a Practitioner — check the seed script's databaseHooks.`
    )
  }

  await db
    .update(users)
    .set({ timezone: practitioner.timezone })
    .where(eq(users.id, practitionerId))

  return { created: true, practitionerId }
}

const ensureLicense = async ({
  db,
  practitionerId,
  license,
}: Readonly<{
  db: Database
  practitionerId: string
  license: SeedLicense
}>): Promise<Readonly<{ created: boolean }>> => {
  const [existing] = await db
    .select({ id: licenses.id })
    .from(licenses)
    .where(
      and(
        eq(licenses.practitionerId, practitionerId),
        eq(licenses.licenseNumber, license.licenseNumber)
      )
    )
    .limit(1)
  if (existing !== undefined) {
    return { created: false }
  }

  await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(licenses)
      .values({
        coTelehealthRegistrationExpiresAt: license.coTelehealth
          ? new Date(license.coTelehealth.expiresAt)
          : null,
        coTelehealthRegistrationIsRegistered:
          license.coTelehealth?.isRegistered ?? false,
        coTelehealthRegistrationRegistrationNumber:
          license.coTelehealth?.registrationNumber ?? null,
        expiresAt: new Date(license.expiresAt),
        issuedAt: new Date(license.issuedAt),
        licenseNumber: license.licenseNumber,
        licenseType: license.licenseType,
        practitionerId,
        renewalCycleMonths: license.renewalCycleMonths,
        state: license.state,
        status: license.status,
      })
      .returning({ id: licenses.id })
    if (created === undefined) {
      throw new Error(`License ${license.licenseNumber} insert returned no row`)
    }
    await recreditLicense({ licenseId: created.id, tx })
  })
  return { created: true }
}

const ensureCourse = async ({
  db,
  practitionerId,
  course,
}: Readonly<{
  db: Database
  practitionerId: string
  course: SeedCourse
}>): Promise<Readonly<{ created: boolean }>> => {
  const completedAt = new Date(course.completedAt)
  const [existing] = await db
    .select({ id: courses.id })
    .from(courses)
    .where(
      and(
        eq(courses.practitionerId, practitionerId),
        eq(courses.title, course.title),
        eq(courses.completedAt, completedAt)
      )
    )
    .limit(1)
  if (existing !== undefined) {
    return { created: false }
  }

  await logCourse({
    course: {
      completedAt,
      format: course.format,
      hours: course.hours,
      provider: course.provider,
      subjectCategories: course.subjectCategories,
      title: course.title,
    },
    db,
    practitionerId,
  })
  return { created: true }
}

/**
 * Seed every fixture Practitioner with their License and Courses, crediting
 * them through the same evaluation service the app uses. Idempotent: rows that
 * already exist are skipped. `target` describes the database `db` connects to;
 * nothing is written unless {@link assertSeedable} proves it is not production.
 */
export const seed = async ({
  db,
  auth,
  target,
}: SeedArgs): Promise<SeedSummary> => {
  assertSeedable(target)

  const summary = {
    coursesCreated: 0,
    coursesSkipped: 0,
    licensesCreated: 0,
    licensesSkipped: 0,
    practitionersCreated: 0,
    practitionersSkipped: 0,
  }

  for (const practitioner of SEED_PRACTITIONERS) {
    const { practitionerId, created } = await ensurePractitioner({
      auth,
      db,
      practitioner,
    })
    if (created) {
      summary.practitionersCreated += 1
    } else {
      summary.practitionersSkipped += 1
    }

    const licenseResult = await ensureLicense({
      db,
      license: practitioner.license,
      practitionerId,
    })
    if (licenseResult.created) {
      summary.licensesCreated += 1
    } else {
      summary.licensesSkipped += 1
    }

    for (const course of practitioner.courses) {
      const courseResult = await ensureCourse({ course, db, practitionerId })
      if (courseResult.created) {
        summary.coursesCreated += 1
      } else {
        summary.coursesSkipped += 1
      }
    }

    log
      .withMetadata({ created, email: practitioner.email, practitionerId })
      .info("seeded practitioner")
  }

  return summary
}
