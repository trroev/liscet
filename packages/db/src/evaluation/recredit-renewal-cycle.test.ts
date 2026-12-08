import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { forPractitioner } from "../practitioner/for-practitioner"
import type { TestDatabaseHandle } from "../testing/create-test-database"
import { createTestDatabase } from "../testing/create-test-database"
import {
  insertCourse,
  insertLicense,
  insertPractitioner,
} from "../testing/fixtures"
import { recreditCourse } from "./recredit"

vi.mock("@repo/rules-engine/rule-sets", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@repo/rules-engine/rule-sets")>()
  return {
    ...actual,
    RULE_SETS: {
      ...actual.RULE_SETS,
      "MI-LMSW-C": {
        ...actual.RULE_SETS["MI-LMSW-C"],
        carryOverMaxHours: 4,
      },
    },
  }
})

describe("credit evaluation renewal cycle", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  it("measures carry-over against the Rule Set's renewal cycle, not the License's", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    const license = await insertLicense({
      db,
      values: {
        expiresAt: new Date("2027-03-31T00:00:00.000Z"),
        practitionerId: practitioner.id,
        renewalCycleMonths: 24,
      },
    })
    const course = await insertCourse({
      db,
      values: {
        completedAt: new Date("2025-01-15T00:00:00.000Z"),
        hours: 6,
        practitionerId: practitioner.id,
        subjectCategories: ["ethics"],
      },
    })

    await db.transaction((tx) => recreditCourse({ courseId: course.id, tx }))

    expect(
      await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).creditsForLicense(license.id)
    ).toEqual([expect.objectContaining({ creditedHours: 6 })])
  })
})
