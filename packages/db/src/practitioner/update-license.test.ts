import { evaluateCourse } from "@repo/rules-engine/evaluators/evaluateCourse"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import type { TestDatabaseHandle } from "../testing/create-test-database"
import { createTestDatabase } from "../testing/create-test-database"
import {
  insertCourse,
  insertLicense,
  insertPractitioner,
} from "../testing/fixtures"
import { forPractitioner } from "./for-practitioner"
import { updateLicense } from "./update-license"

vi.mock(
  "@repo/rules-engine/evaluators/evaluateCourse",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@repo/rules-engine/evaluators/evaluateCourse")
      >()
    return { evaluateCourse: vi.fn(actual.evaluateCourse) }
  }
)

const values = {
  expiresAt: new Date("2028-03-31T00:00:00.000Z"),
  renewalCycleMonths: 36,
}

describe("updateLicense", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  it("updates the owner's License and re-credits it", async () => {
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

    const updated = await updateLicense({
      db,
      licenseId: license.id,
      practitionerId: practitioner.id,
      values,
    })

    expect(updated).toMatchObject({ id: license.id, ...values })
    expect(
      await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).creditsForLicense(license.id)
    ).toEqual([expect.objectContaining({ courseId: course.id })])
  })

  it("returns null and changes nothing for another Practitioner's License", async () => {
    const { db } = testDatabase
    const owner = await insertPractitioner({ db })
    const intruder = await insertPractitioner({ db })
    const license = await insertLicense({
      db,
      values: { practitionerId: owner.id },
    })

    const updated = await updateLicense({
      db,
      licenseId: license.id,
      practitionerId: intruder.id,
      values,
    })

    expect(updated).toBeNull()
    expect(
      await forPractitioner({ db, practitionerId: owner.id }).licenses()
    ).toEqual([expect.objectContaining({ expiresAt: license.expiresAt })])
  })

  it("returns null for an id that is not a License id", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })

    expect(
      await updateLicense({
        db,
        licenseId: "not-a-uuid",
        practitionerId: practitioner.id,
        values,
      })
    ).toBeNull()
  })

  it("rolls back the update when evaluation fails", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    const license = await insertLicense({
      db,
      values: { practitionerId: practitioner.id },
    })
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
      updateLicense({
        db,
        licenseId: license.id,
        practitionerId: practitioner.id,
        values,
      })
    ).rejects.toThrow("engine bug")

    expect(
      await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).licenses()
    ).toEqual([expect.objectContaining({ expiresAt: license.expiresAt })])
  })
})
