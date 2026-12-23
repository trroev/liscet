import type { TestDatabaseHandle } from "../testing/create-test-database"

import { evaluateCourse } from "@repo/rules-engine/evaluators/evaluateCourse"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

import { createTestDatabase } from "../testing/create-test-database"
import {
  insertCourse,
  insertLicense,
  insertPractitioner,
} from "../testing/fixtures"
import { addLicense } from "./add-license"
import { forPractitioner } from "./for-practitioner"

vi.mock(
  "@repo/rules-engine/evaluators/evaluateCourse",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@repo/rules-engine/evaluators/evaluateCourse")
      >()
    return { evaluateCourse: vi.fn(actual.evaluateCourse) }
  },
)

const michigan = {
  expiresAt: new Date("2027-03-31T00:00:00.000Z"),
  issuedAt: new Date("2024-04-01T00:00:00.000Z"),
  licenseNumber: "6801-123456",
  licenseType: "LMSW-C",
  state: "MI",
} as const

describe("addLicense", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  it("adds an Active License and credits the Practitioner's existing Courses to it", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    await insertLicense({
      db,
      values: {
        licenseType: "LICSW",
        practitionerId: practitioner.id,
        state: "CT",
      },
    })
    const course = await insertCourse({
      db,
      values: {
        practitionerId: practitioner.id,
        subjectCategories: ["ethics"],
      },
    })

    const result = await addLicense({
      db,
      license: michigan,
      practitionerId: practitioner.id,
    })

    expect(result).toMatchObject({
      license: { ...michigan, status: "active" },
      status: "ok",
    })
    const reads = forPractitioner({ db, practitionerId: practitioner.id })
    expect(await reads.licenses()).toHaveLength(2)
    if (result.status !== "ok") {
      throw new Error("expected ok")
    }
    expect(await reads.creditsForLicense(result.license.id)).toEqual([
      expect.objectContaining({ courseId: course.id }),
    ])
  })

  it("refuses a second License with the same state and license type", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    await insertLicense({
      db,
      values: {
        licenseType: "LMSW-C",
        practitionerId: practitioner.id,
        state: "MI",
      },
    })

    const result = await addLicense({
      db,
      license: michigan,
      practitionerId: practitioner.id,
    })

    expect(result).toEqual({ status: "duplicate" })
    expect(
      await forPractitioner({ db, practitionerId: practitioner.id }).licenses(),
    ).toHaveLength(1)
  })

  it("allows the same state and license type for a different Practitioner", async () => {
    const { db } = testDatabase
    const other = await insertPractitioner({ db })
    await insertLicense({
      db,
      values: { licenseType: "LMSW-C", practitionerId: other.id, state: "MI" },
    })
    const practitioner = await insertPractitioner({ db })

    const result = await addLicense({
      db,
      license: michigan,
      practitionerId: practitioner.id,
    })

    expect(result.status).toBe("ok")
  })

  it("rolls back the insert when evaluation fails", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    await insertCourse({
      db,
      values: {
        practitionerId: practitioner.id,
        subjectCategories: ["ethics"],
      },
    })
    vi.mocked(evaluateCourse).mockImplementationOnce(() => {
      throw new Error("engine bug")
    })

    await expect(
      addLicense({ db, license: michigan, practitionerId: practitioner.id }),
    ).rejects.toThrow("engine bug")

    expect(
      await forPractitioner({ db, practitionerId: practitioner.id }).licenses(),
    ).toEqual([])
  })
})
