import type { TestDatabaseHandle } from "../testing/create-test-database"

import { eq } from "drizzle-orm"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { forPractitioner } from "../practitioner/for-practitioner"
import { licenses } from "../schema"
import { createTestDatabase } from "../testing/create-test-database"
import {
  insertCourse,
  insertCourseCredit,
  insertLicense,
  insertPractitioner,
} from "../testing/fixtures"
import { licenseIdsForRuleSet } from "./license-ids-for-rule-set"
import { recreditCourse, recreditLicense } from "./recredit"

describe("credit evaluation", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  describe("recreditCourse", () => {
    it("credits a Course across every Active License", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const ca = await insertLicense({
        db,
        values: {
          licenseType: "LCSW",
          practitionerId: practitioner.id,
          state: "CA",
        },
      })
      const mi = await insertLicense({
        db,
        values: { practitionerId: practitioner.id },
      })
      const course = await insertCourse({
        db,
        values: {
          hours: 6,
          practitionerId: practitioner.id,
          subjectCategories: ["law-and-ethics", "ethics"],
        },
      })

      const summary = await db.transaction((tx) =>
        recreditCourse({ courseId: course.id, tx }),
      )

      const reads = forPractitioner({ db, practitionerId: practitioner.id })
      expect(summary).toEqual({ created: 2, deleted: 0, updated: 0 })
      expect(await reads.creditsForLicense(ca.id)).toEqual([
        expect.objectContaining({
          courseId: course.id,
          creditedCategories: ["law-and-ethics"],
          creditedHours: 6,
          ruleSetKey: "CA-LCSW",
        }),
      ])
      expect(await reads.creditsForLicense(mi.id)).toEqual([
        expect.objectContaining({
          courseId: course.id,
          creditedCategories: ["ethics"],
          creditedHours: 6,
          ruleSetKey: "MI-LMSW-C",
        }),
      ])
    })

    it("gives Inactive Licenses no credit", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const revoked = await insertLicense({
        db,
        values: { practitionerId: practitioner.id, status: "revoked" },
      })
      const course = await insertCourse({
        db,
        values: {
          practitionerId: practitioner.id,
          subjectCategories: ["ethics"],
        },
      })

      await db.transaction((tx) => recreditCourse({ courseId: course.id, tx }))

      expect(
        await forPractitioner({
          db,
          practitionerId: practitioner.id,
        }).creditsForLicense(revoked.id),
      ).toEqual([])
    })

    it("removes credits the Course no longer earns and rewrites the rest", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const ca = await insertLicense({
        db,
        values: {
          licenseType: "LCSW",
          practitionerId: practitioner.id,
          state: "CA",
        },
      })
      const mi = await insertLicense({
        db,
        values: {
          expiresAt: new Date("2028-12-31T00:00:00.000Z"),
          practitionerId: practitioner.id,
        },
      })
      const course = await insertCourse({
        db,
        values: {
          completedAt: new Date("2025-06-01T00:00:00.000Z"),
          hours: 2,
          practitionerId: practitioner.id,
          subjectCategories: ["law-and-ethics"],
        },
      })
      await insertCourseCredit({
        db,
        values: {
          courseId: course.id,
          creditedCategories: ["law-and-ethics"],
          creditedHours: 9,
          licenseId: ca.id,
          ruleSetKey: "CA-LCSW",
        },
      })
      await insertCourseCredit({
        db,
        values: {
          courseId: course.id,
          creditedCategories: ["ethics"],
          licenseId: mi.id,
        },
      })

      const summary = await db.transaction((tx) =>
        recreditCourse({ courseId: course.id, tx }),
      )

      const reads = forPractitioner({ db, practitionerId: practitioner.id })
      expect(summary).toEqual({ created: 0, deleted: 1, updated: 1 })
      expect(await reads.creditsForLicense(mi.id)).toEqual([])
      expect(await reads.creditsForLicense(ca.id)).toEqual([
        expect.objectContaining({
          creditedCategories: ["law-and-ethics"],
          creditedHours: 2,
        }),
      ])
    })
  })

  describe("recreditLicense", () => {
    it("credits a License with each of the Practitioner's qualifying Courses", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const license = await insertLicense({
        db,
        values: { practitionerId: practitioner.id },
      })
      const ethics = await insertCourse({
        db,
        values: {
          practitionerId: practitioner.id,
          subjectCategories: ["ethics"],
        },
      })
      const uncategorised = await insertCourse({
        db,
        values: {
          practitionerId: practitioner.id,
          subjectCategories: ["basket-weaving"],
        },
      })
      await insertCourse({
        db,
        values: {
          completedAt: new Date("2023-06-01T00:00:00.000Z"),
          practitionerId: practitioner.id,
          subjectCategories: ["ethics"],
        },
      })

      const summary = await db.transaction((tx) =>
        recreditLicense({ licenseId: license.id, tx }),
      )

      expect(summary).toEqual({ created: 2, deleted: 0, updated: 0 })
      const credits = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).creditsForLicense(license.id)
      expect(credits).toHaveLength(2)
      expect(credits).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            courseId: ethics.id,
            creditedCategories: ["ethics"],
          }),
          expect.objectContaining({
            courseId: uncategorised.id,
            creditedCategories: [],
          }),
        ]),
      )
    })

    it("clears every credit when the License goes inactive", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const license = await insertLicense({
        db,
        values: { practitionerId: practitioner.id },
      })
      const course = await insertCourse({
        db,
        values: {
          practitionerId: practitioner.id,
          subjectCategories: ["ethics"],
        },
      })
      await db.transaction((tx) => recreditCourse({ courseId: course.id, tx }))
      await db
        .update(licenses)
        .set({ status: "lapsed" })
        .where(eq(licenses.id, license.id))

      const summary = await db.transaction((tx) =>
        recreditLicense({ licenseId: license.id, tx }),
      )

      expect(summary).toEqual({ created: 0, deleted: 1, updated: 0 })
      expect(
        await forPractitioner({
          db,
          practitionerId: practitioner.id,
        }).creditsForLicense(license.id),
      ).toEqual([])
    })
  })

  describe("licenseIdsForRuleSet", () => {
    it("pages through every License of the Rule Set's pair, whatever its status or owner", async () => {
      const { db } = testDatabase
      const ada = await insertPractitioner({ db })
      const grace = await insertPractitioner({ db })
      const covered = [
        await insertLicense({
          db,
          values: { licenseType: "LICSW", practitionerId: ada.id, state: "CT" },
        }),
        await insertLicense({
          db,
          values: {
            licenseType: "LICSW",
            practitionerId: grace.id,
            state: "CT",
            status: "lapsed",
          },
        }),
      ]
      await insertLicense({
        db,
        values: { licenseType: "LICSW", practitionerId: ada.id, state: "MA" },
      })
      const page = (offset: number) =>
        licenseIdsForRuleSet({
          db,
          licenseType: "LICSW",
          limit: 1,
          offset,
          state: "CT",
        })

      const ids = [...(await page(0)), ...(await page(1))]

      expect(ids).toEqual(expect.arrayContaining(covered.map(({ id }) => id)))
      expect(ids).toHaveLength(covered.length)
      expect(await page(2)).toEqual([])
    })
  })
})
