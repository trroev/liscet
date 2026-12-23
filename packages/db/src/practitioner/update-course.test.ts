import type { TestDatabaseHandle } from "../testing/create-test-database"

import { evaluateCourse } from "@repo/rules-engine/evaluators/evaluateCourse"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

import { createTestDatabase } from "../testing/create-test-database"
import {
  insertCourse,
  insertLicense,
  insertPractitioner,
} from "../testing/fixtures"
import { forPractitioner } from "./for-practitioner"
import { logCourse } from "./log-course"
import { updateCourse } from "./update-course"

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

const ethicsCourse = {
  approvingBody: null,
  completedAt: new Date("2025-06-01T00:00:00.000Z"),
  format: "live",
  hours: 3,
  provider: "NASW",
  subjectCategories: ["ethics"],
  title: "Ethics 101",
} as const

const editedCourse = {
  approvingBody: "APA",
  completedAt: new Date("2025-07-01T00:00:00.000Z"),
  format: "in-person",
  hours: 5,
  provider: null,
  subjectCategories: [],
  title: "Ethics 102",
} as const

describe("updateCourse", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  it("saves every field and re-credits the Course to the Active Licenses", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    const license = await insertLicense({
      db,
      values: { practitionerId: practitioner.id },
    })
    const course = await logCourse({
      course: ethicsCourse,
      db,
      practitionerId: practitioner.id,
    })

    const result = await updateCourse({
      certificate: { action: "keep" },
      course: editedCourse,
      courseId: course.id,
      db,
      practitionerId: practitioner.id,
    })

    const reads = forPractitioner({ db, practitionerId: practitioner.id })
    expect(result).toEqual({ status: "ok", staleCertificateBlobPathname: null })
    expect(await reads.course(course.id)).toEqual(
      expect.objectContaining({ ...editedCourse, subjectCategories: [] }),
    )
    expect(await reads.creditsForLicense(license.id)).toEqual([
      expect.objectContaining({
        approvingBody: "APA",
        courseId: course.id,
        creditedCategories: [],
        creditedHours: 5,
        format: "in-person",
      }),
    ])
  })

  it("keeps the certificate by default", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    const course = await insertCourse({
      db,
      values: {
        certificateBlobPathname: "certificates/kept.pdf",
        practitionerId: practitioner.id,
      },
    })

    const result = await updateCourse({
      certificate: { action: "keep" },
      course: editedCourse,
      courseId: course.id,
      db,
      practitionerId: practitioner.id,
    })

    expect(result).toEqual({ status: "ok", staleCertificateBlobPathname: null })
    expect(
      await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).certificateFor(course.id),
    ).toEqual({ blobPathname: "certificates/kept.pdf", status: "ok" })
  })

  it("replaces the certificate and returns the old pathname to delete", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    const course = await insertCourse({
      db,
      values: {
        certificateBlobPathname: "certificates/old.pdf",
        practitionerId: practitioner.id,
      },
    })

    const result = await updateCourse({
      certificate: { action: "replace", blobPathname: "certificates/new.pdf" },
      course: editedCourse,
      courseId: course.id,
      db,
      practitionerId: practitioner.id,
    })

    expect(result).toEqual({
      status: "ok",
      staleCertificateBlobPathname: "certificates/old.pdf",
    })
    expect(
      await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).certificateFor(course.id),
    ).toEqual({ blobPathname: "certificates/new.pdf", status: "ok" })
  })

  it("removes the certificate and returns the old pathname to delete", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    const course = await insertCourse({
      db,
      values: {
        certificateBlobPathname: "certificates/old.pdf",
        practitionerId: practitioner.id,
      },
    })

    const result = await updateCourse({
      certificate: { action: "remove" },
      course: editedCourse,
      courseId: course.id,
      db,
      practitionerId: practitioner.id,
    })

    expect(result).toEqual({
      status: "ok",
      staleCertificateBlobPathname: "certificates/old.pdf",
    })
    expect(
      await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).certificateFor(course.id),
    ).toEqual({ status: "no-certificate" })
  })

  it("refuses another Practitioner's Course and a malformed id", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    const other = await insertPractitioner({ db })
    const othersCourse = await insertCourse({
      db,
      values: { practitionerId: other.id, title: "Theirs" },
    })

    for (const courseId of [othersCourse.id, "not-a-uuid"]) {
      expect(
        await updateCourse({
          certificate: { action: "remove" },
          course: editedCourse,
          courseId,
          db,
          practitionerId: practitioner.id,
        }),
      ).toEqual({ status: "not-found" })
    }
    expect(
      await forPractitioner({ db, practitionerId: other.id }).course(
        othersCourse.id,
      ),
    ).toEqual(expect.objectContaining({ title: "Theirs" }))
  })

  it("rolls back the edit when re-crediting fails", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    await insertLicense({ db, values: { practitionerId: practitioner.id } })
    const course = await logCourse({
      course: ethicsCourse,
      db,
      practitionerId: practitioner.id,
    })
    vi.mocked(evaluateCourse).mockImplementationOnce(() => {
      throw new Error("engine bug")
    })

    await expect(
      updateCourse({
        certificate: { action: "keep" },
        course: editedCourse,
        courseId: course.id,
        db,
        practitionerId: practitioner.id,
      }),
    ).rejects.toThrow("engine bug")

    expect(
      await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).course(course.id),
    ).toEqual(expect.objectContaining({ title: "Ethics 101" }))
  })
})
