import { afterAll, beforeAll, describe, expect, it } from "vitest"
import type { TestDatabaseHandle } from "../testing/create-test-database"
import { createTestDatabase } from "../testing/create-test-database"
import {
  insertCourse,
  insertCourseCredit,
  insertLicense,
  insertPractitioner,
} from "../testing/fixtures"
import { forPractitioner } from "./for-practitioner"

describe("forPractitioner", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  describe("licenses", () => {
    it("returns only the Practitioner's own Licenses, soonest-expiring first", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const other = await insertPractitioner({ db })
      const later = await insertLicense({
        db,
        values: {
          practitionerId: practitioner.id,
          expiresAt: new Date("2028-01-01T00:00:00.000Z"),
          status: "lapsed",
        },
      })
      const sooner = await insertLicense({
        db,
        values: {
          practitionerId: practitioner.id,
          expiresAt: new Date("2027-01-01T00:00:00.000Z"),
        },
      })
      await insertLicense({ db, values: { practitionerId: other.id } })

      const licenses = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).licenses()

      expect(licenses.map((license) => license.id)).toEqual([
        sooner.id,
        later.id,
      ])
    })
  })

  describe("activeLicenses", () => {
    it("returns only the Practitioner's own Active Licenses", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const other = await insertPractitioner({ db })
      const active = await insertLicense({
        db,
        values: { practitionerId: practitioner.id },
      })
      await insertLicense({
        db,
        values: { practitionerId: practitioner.id, status: "suspended" },
      })
      await insertLicense({ db, values: { practitionerId: other.id } })

      const licenses = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).activeLicenses()

      expect(licenses.map((license) => license.id)).toEqual([active.id])
    })
  })

  describe("courses", () => {
    it("returns only the Practitioner's own Courses, newest completion first, with their subject categories in order", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const other = await insertPractitioner({ db })
      const older = await insertCourse({
        db,
        values: {
          practitionerId: practitioner.id,
          completedAt: new Date("2025-01-01T00:00:00.000Z"),
        },
      })
      const newer = await insertCourse({
        db,
        values: {
          practitionerId: practitioner.id,
          completedAt: new Date("2025-06-01T00:00:00.000Z"),
          subjectCategories: ["ethics", "pain-management"],
        },
      })
      await insertCourse({
        db,
        values: { practitionerId: other.id, subjectCategories: ["ethics"] },
      })

      const courses = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).courses()

      expect(
        courses.map(({ id, subjectCategories }) => ({ id, subjectCategories }))
      ).toEqual([
        { id: newer.id, subjectCategories: ["ethics", "pain-management"] },
        { id: older.id, subjectCategories: [] },
      ])
    })
  })

  describe("creditsForLicense", () => {
    it("returns the Course Credits for one of the Practitioner's Licenses, with credited categories", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const license = await insertLicense({
        db,
        values: { practitionerId: practitioner.id },
      })
      const otherLicense = await insertLicense({
        db,
        values: { practitionerId: practitioner.id },
      })
      const course = await insertCourse({
        db,
        values: { practitionerId: practitioner.id },
      })
      const credit = await insertCourseCredit({
        db,
        values: {
          courseId: course.id,
          licenseId: license.id,
          creditedCategories: ["ethics"],
        },
      })
      await insertCourseCredit({
        db,
        values: { courseId: course.id, licenseId: otherLicense.id },
      })

      const credits = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).creditsForLicense(license.id)

      expect(credits).toEqual([
        expect.objectContaining({
          id: credit.id,
          creditedCategories: ["ethics"],
          creditedHours: 3,
        }),
      ])
    })

    it("returns nothing for another Practitioner's License", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const other = await insertPractitioner({ db })
      const othersLicense = await insertLicense({
        db,
        values: { practitionerId: other.id },
      })
      const othersCourse = await insertCourse({
        db,
        values: { practitionerId: other.id },
      })
      await insertCourseCredit({
        db,
        values: { courseId: othersCourse.id, licenseId: othersLicense.id },
      })

      const credits = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).creditsForLicense(othersLicense.id)

      expect(credits).toEqual([])
    })
  })
})
