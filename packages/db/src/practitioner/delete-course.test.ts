import type { TestDatabaseHandle } from "../testing/create-test-database"

import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { createTestDatabase } from "../testing/create-test-database"
import {
  insertCourse,
  insertCourseCredit,
  insertLicense,
  insertPractitioner,
} from "../testing/fixtures"
import { deleteCourse } from "./delete-course"
import { forPractitioner } from "./for-practitioner"

describe("deleteCourse", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  it("deletes the Course with its Course Credits and returns its certificate pathname", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    const license = await insertLicense({
      db,
      values: { practitionerId: practitioner.id },
    })
    const course = await insertCourse({
      db,
      values: {
        certificateBlobPathname: "certificates/ethics.pdf",
        practitionerId: practitioner.id,
      },
    })
    await insertCourseCredit({
      db,
      values: { courseId: course.id, licenseId: license.id },
    })

    const deleted = await deleteCourse({
      courseId: course.id,
      db,
      practitionerId: practitioner.id,
    })

    const reads = forPractitioner({ db, practitionerId: practitioner.id })
    expect(deleted).toEqual({
      certificateBlobPathname: "certificates/ethics.pdf",
    })
    expect(await reads.courses()).toEqual([])
    expect(await reads.creditsForLicense(license.id)).toEqual([])
  })

  it("returns a null pathname for a Course without a certificate", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    const course = await insertCourse({
      db,
      values: { practitionerId: practitioner.id },
    })

    expect(
      await deleteCourse({
        courseId: course.id,
        db,
        practitionerId: practitioner.id,
      }),
    ).toEqual({ certificateBlobPathname: null })
  })

  it("leaves another Practitioner's Course alone and returns null", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    const other = await insertPractitioner({ db })
    const othersCourse = await insertCourse({
      db,
      values: { practitionerId: other.id },
    })

    expect(
      await deleteCourse({
        courseId: othersCourse.id,
        db,
        practitionerId: practitioner.id,
      }),
    ).toBeNull()
    expect(
      await forPractitioner({ db, practitionerId: other.id }).courses(),
    ).toHaveLength(1)
  })

  it("returns null for a malformed Course id", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })

    expect(
      await deleteCourse({
        courseId: "not-a-uuid",
        db,
        practitionerId: practitioner.id,
      }),
    ).toBeNull()
  })
})
