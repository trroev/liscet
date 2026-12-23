import type { TestDatabaseHandle } from "../testing/create-test-database"

import { afterAll, beforeAll, describe, expect, it } from "vitest"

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
        courses.map(({ id, subjectCategories }) => ({ id, subjectCategories })),
      ).toEqual([
        { id: newer.id, subjectCategories: ["ethics", "pain-management"] },
        { id: older.id, subjectCategories: [] },
      ])
    })
  })

  describe("courseSuggestions", () => {
    it("suggests the Practitioner's own distinct Providers, most recent completion first", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const other = await insertPractitioner({ db })
      const logged = (provider: string | null, completedAt: string) =>
        insertCourse({
          db,
          values: {
            completedAt: new Date(`${completedAt}T00:00:00.000Z`),
            practitionerId: practitioner.id,
            provider,
          },
        })
      await logged("NASW", "2025-01-01")
      await logged("PESI", "2025-03-01")
      await logged(null, "2025-04-01")
      await logged("  ", "2025-04-15")
      await logged("nasw ", "2025-05-01")
      await insertCourse({
        db,
        values: {
          completedAt: new Date("2025-12-01T00:00:00.000Z"),
          practitionerId: other.id,
          provider: "Someone Else's Provider",
        },
      })

      const { providers } = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).courseSuggestions()

      expect(providers).toEqual(["nasw", "PESI"])
    })

    it("suggests the Practitioner's own distinct titles, each with the Provider of its most recent Course", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const other = await insertPractitioner({ db })
      const logged = (
        title: string,
        provider: string | null,
        completedAt: string,
      ) =>
        insertCourse({
          db,
          values: {
            completedAt: new Date(`${completedAt}T00:00:00.000Z`),
            practitionerId: practitioner.id,
            provider,
            title,
          },
        })
      await logged("Ethics for Clinicians", "NASW", "2024-01-01")
      await logged("Trauma-Informed Care", null, "2025-02-01")
      await logged("ethics for clinicians", "PESI", "2025-06-01")
      await insertCourse({
        db,
        values: {
          completedAt: new Date("2025-12-01T00:00:00.000Z"),
          practitionerId: other.id,
          title: "Someone Else's Course",
        },
      })

      const { titles } = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).courseSuggestions()

      expect(titles).toEqual([
        { provider: "PESI", title: "ethics for clinicians" },
        { provider: null, title: "Trauma-Informed Care" },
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

  describe("creditsForCourses", () => {
    it("returns each credit on the Practitioner's Courses with its License's label fields", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const license = await insertLicense({
        db,
        values: {
          practitionerId: practitioner.id,
          state: "CA",
          licenseType: "LCSW",
          licenseNumber: "ABC-123",
        },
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
          creditedCategories: ["law-and-ethics"],
        },
      })

      const credits = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).creditsForCourses([course.id])

      expect(credits).toEqual([
        expect.objectContaining({
          id: credit.id,
          courseId: course.id,
          creditedCategories: ["law-and-ethics"],
          license: {
            id: license.id,
            licenseNumber: "ABC-123",
            licenseType: "LCSW",
            state: "CA",
          },
        }),
      ])
    })

    it("returns nothing for another Practitioner's Courses", async () => {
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
      }).creditsForCourses([othersCourse.id])

      expect(credits).toEqual([])
    })

    it("returns nothing when given no Courses", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })

      const credits = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).creditsForCourses([])

      expect(credits).toEqual([])
    })
  })

  describe("certificateFor", () => {
    it("returns the blob pathname of the Practitioner's own certificate", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const course = await insertCourse({
        db,
        values: {
          certificateBlobPathname: "certificates/cert-abc.pdf",
          practitionerId: practitioner.id,
        },
      })

      const result = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).certificateFor(course.id)

      expect(result).toEqual({
        blobPathname: "certificates/cert-abc.pdf",
        status: "ok",
      })
    })

    it("reports a Course without a certificate", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const course = await insertCourse({
        db,
        values: { practitionerId: practitioner.id },
      })

      const result = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).certificateFor(course.id)

      expect(result).toEqual({ status: "no-certificate" })
    })

    it("reports a malformed Course id as not found", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })

      const result = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).certificateFor("not-a-uuid")

      expect(result).toEqual({ status: "not-found" })
    })

    it("reports another Practitioner's certificate as not found", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const other = await insertPractitioner({ db })
      const othersCourse = await insertCourse({
        db,
        values: {
          certificateBlobPathname: "certificates/theirs.pdf",
          practitionerId: other.id,
        },
      })

      const result = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).certificateFor(othersCourse.id)

      expect(result).toEqual({ status: "not-found" })
    })
  })
  describe("course", () => {
    it("returns one of the Practitioner's own Courses", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const course = await insertCourse({
        db,
        values: { practitionerId: practitioner.id, title: "Ethics 101" },
      })

      const result = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).course(course.id)

      expect(result).toEqual(
        expect.objectContaining({ id: course.id, title: "Ethics 101" }),
      )
    })

    it("returns null for a malformed id or another Practitioner's Course", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const other = await insertPractitioner({ db })
      const othersCourse = await insertCourse({
        db,
        values: { practitionerId: other.id },
      })
      const reads = forPractitioner({ db, practitionerId: practitioner.id })

      expect(await reads.course("not-a-uuid")).toBeNull()
      expect(await reads.course(othersCourse.id)).toBeNull()
    })
  })
})
