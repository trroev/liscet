import { randomUUID } from "node:crypto"
import {
  courseCredits,
  courseCreditsTexts,
  courses,
  coursesTexts,
  licenses,
  users,
} from "../schema"
import type { TestDb } from "./create-test-database"

type Practitioner = typeof users.$inferSelect
type License = typeof licenses.$inferSelect
type Course = typeof courses.$inferSelect
type CourseCredit = typeof courseCredits.$inferSelect

type FixtureArgs<TValues> = Readonly<{ db: TestDb; values: Readonly<TValues> }>

const insertOne = async <TRow>(rows: Promise<Array<TRow>>): Promise<TRow> => {
  const [row] = await rows
  if (row === undefined) {
    throw new Error("fixture insert returned no row")
  }
  return row
}

export const insertPractitioner = ({
  db,
  values = {},
}: Readonly<{
  db: TestDb
  values?: Readonly<Partial<typeof users.$inferInsert>>
}>): Promise<Practitioner> => {
  const id = randomUUID()
  return insertOne(
    db
      .insert(users)
      .values({
        email: `${id}@example.test`,
        betterAuthId: id,
        displayName: "Test Practitioner",
        slug: `practitioner-${id.slice(0, 8)}`,
        timezone: "America/Detroit",
        ...values,
      })
      .returning()
  )
}

export const insertLicense = ({
  db,
  values,
}: FixtureArgs<
  Pick<typeof licenses.$inferInsert, "practitionerId"> &
    Partial<typeof licenses.$inferInsert>
>): Promise<License> =>
  insertOne(
    db
      .insert(licenses)
      .values({
        state: "MI",
        licenseType: "LMSW-C",
        licenseNumber: randomUUID().slice(0, 8),
        issuedAt: new Date("2024-04-01T00:00:00.000Z"),
        expiresAt: new Date("2027-03-31T00:00:00.000Z"),
        ...values,
      })
      .returning()
  )

export const insertCourse = async ({
  db,
  values: { subjectCategories = [], ...values },
}: FixtureArgs<
  Pick<typeof courses.$inferInsert, "practitionerId"> &
    Partial<typeof courses.$inferInsert> & {
      subjectCategories?: ReadonlyArray<string>
    }
>): Promise<Course> => {
  const course = await insertOne(
    db
      .insert(courses)
      .values({
        title: "Test Course",
        completedAt: new Date("2025-06-01T00:00:00.000Z"),
        hours: 3,
        format: "live",
        ...values,
      })
      .returning()
  )
  if (subjectCategories.length > 0) {
    await db.insert(coursesTexts).values(
      subjectCategories.map((text, order) => ({
        order: order + 1,
        parentId: course.id,
        path: "subjectCategories",
        text,
      }))
    )
  }
  return course
}

export const insertCourseCredit = async ({
  db,
  values: { creditedCategories = [], ...values },
}: FixtureArgs<
  Pick<typeof courseCredits.$inferInsert, "courseId" | "licenseId"> &
    Partial<typeof courseCredits.$inferInsert> & {
      creditedCategories?: ReadonlyArray<string>
    }
>): Promise<CourseCredit> => {
  const credit = await insertOne(
    db
      .insert(courseCredits)
      .values({
        creditedHours: 3,
        completedAt: new Date("2025-06-01T00:00:00.000Z"),
        format: "live",
        evaluatedAt: new Date("2025-06-01T00:00:00.000Z"),
        ruleSetKey: "MI-LMSW-C",
        ruleSetVersion: 1,
        ...values,
      })
      .returning()
  )
  if (creditedCategories.length > 0) {
    await db.insert(courseCreditsTexts).values(
      creditedCategories.map((text, order) => ({
        order: order + 1,
        parentId: credit.id,
        path: "creditedCategories",
        text,
      }))
    )
  }
  return credit
}
