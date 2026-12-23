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
import { removeLicense } from "./remove-license"

describe("removeLicense", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  it("removes the owner's License and its Course Credits but keeps their Courses", async () => {
    const { db } = testDatabase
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

    const removed = await removeLicense({
      db,
      licenseId: license.id,
      practitionerId: practitioner.id,
    })

    expect(removed).toBe(true)
    const reads = forPractitioner({ db, practitionerId: practitioner.id })
    expect(await reads.licenses()).toEqual([])
    expect(await reads.creditsForLicense(license.id)).toEqual([])
    expect(await reads.courses()).toEqual([
      expect.objectContaining({ id: course.id }),
    ])
  })

  it("returns false and keeps another Practitioner's License", async () => {
    const { db } = testDatabase
    const owner = await insertPractitioner({ db })
    const intruder = await insertPractitioner({ db })
    const license = await insertLicense({
      db,
      values: { practitionerId: owner.id },
    })

    expect(
      await removeLicense({
        db,
        licenseId: license.id,
        practitionerId: intruder.id,
      }),
    ).toBe(false)
    expect(
      await forPractitioner({ db, practitionerId: owner.id }).licenses(),
    ).toHaveLength(1)
  })

  it("returns false for an id that is not a License id", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })

    expect(
      await removeLicense({
        db,
        licenseId: "not-a-uuid",
        practitionerId: practitioner.id,
      }),
    ).toBe(false)
  })
})
