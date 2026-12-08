import { eq } from "drizzle-orm"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { notificationLogged } from "../notifications/notification-reads"
import { recordNotification } from "../notifications/record-notification"
import { forPractitioner } from "../practitioner/for-practitioner"
import { practitionerById } from "../practitioner/lookups"
import type {
  TestDatabaseHandle,
  TestDb,
} from "../testing/create-test-database"
import { createTestDatabase } from "../testing/create-test-database"
import {
  insertCourse,
  insertCourseCredit,
  insertLicense,
  insertPractitioner,
} from "../testing/fixtures"
import { courses, licenses, user } from "./index"

const NOTIFICATION = {
  notificationType: "renewal-90d",
  sentForDate: "2026-12-01",
} as const

/** A Practitioner with a License, a Course, its Course Credit and a notification. */
const insertOwnedRecords = async (db: TestDb) => {
  const practitioner = await insertPractitioner({ db })
  const license = await insertLicense({
    db,
    values: { practitionerId: practitioner.id },
  })
  const course = await insertCourse({
    db,
    values: { practitionerId: practitioner.id },
  })
  await insertCourseCredit({
    db,
    values: { courseId: course.id, licenseId: license.id },
  })
  await recordNotification({
    ...NOTIFICATION,
    db,
    licenseId: license.id,
    practitionerId: practitioner.id,
    sentAt: new Date("2026-12-01T12:00:00.000Z"),
  })
  return { course, license, practitioner }
}

const holdings = async ({
  db,
  practitionerId,
  licenseId,
}: Readonly<{ db: TestDb; practitionerId: string; licenseId: string }>) => {
  const reads = forPractitioner({ db, practitionerId })
  return {
    courses: (await reads.courses()).length,
    credits: (await reads.creditsForLicense(licenseId)).length,
    licenses: (await reads.licenses()).length,
    notified: await notificationLogged({
      ...NOTIFICATION,
      db,
      licenseId,
      practitionerId,
    }),
  }
}

describe("deletes cascade through the foreign keys", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  it("removes everything a deleted Practitioner owns, and nothing of anyone else's", async () => {
    const { db } = testDatabase
    const { practitioner, license } = await insertOwnedRecords(db)
    const bystander = await insertOwnedRecords(db)

    await db.delete(user).where(eq(user.id, practitioner.id))

    expect(
      await practitionerById({ db, practitionerId: practitioner.id })
    ).toBeNull()
    expect(
      await holdings({
        db,
        licenseId: license.id,
        practitionerId: practitioner.id,
      })
    ).toEqual({ courses: 0, credits: 0, licenses: 0, notified: false })
    expect(
      await holdings({
        db,
        licenseId: bystander.license.id,
        practitionerId: bystander.practitioner.id,
      })
    ).toEqual({ courses: 1, credits: 1, licenses: 1, notified: true })
  })

  it("removes a deleted License's Course Credits and notifications, keeping its Courses", async () => {
    const { db } = testDatabase
    const { practitioner, license } = await insertOwnedRecords(db)

    await db.delete(licenses).where(eq(licenses.id, license.id))

    expect(
      await holdings({
        db,
        licenseId: license.id,
        practitionerId: practitioner.id,
      })
    ).toEqual({ courses: 1, credits: 0, licenses: 0, notified: false })
  })

  it("removes a deleted Course's Course Credits, keeping its License", async () => {
    const { db } = testDatabase
    const { practitioner, license, course } = await insertOwnedRecords(db)

    await db.delete(courses).where(eq(courses.id, course.id))

    expect(
      await holdings({
        db,
        licenseId: license.id,
        practitionerId: practitioner.id,
      })
    ).toEqual({ courses: 0, credits: 0, licenses: 1, notified: true })
  })
})
