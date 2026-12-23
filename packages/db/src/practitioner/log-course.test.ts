import type { TestDatabaseHandle } from "../testing/create-test-database"

import { evaluateCourse } from "@repo/rules-engine/evaluators/evaluateCourse"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

import { summarizeLicenseFromRows } from "../evaluation/summarize-license-from-rows"
import { createTestDatabase } from "../testing/create-test-database"
import { insertLicense, insertPractitioner } from "../testing/fixtures"
import { forPractitioner } from "./for-practitioner"
import { logCourse } from "./log-course"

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
  subjectCategories: ["ethics", "boundaries"],
  title: "Ethics 101",
} as const

describe("logCourse", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  it("saves the Course and credits it to the Practitioner's Active Licenses", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    const license = await insertLicense({
      db,
      values: { practitionerId: practitioner.id },
    })

    const course = await logCourse({
      course: {
        ...ethicsCourse,
        subjectCategories: [...ethicsCourse.subjectCategories],
      },
      db,
      practitionerId: practitioner.id,
    })

    const reads = forPractitioner({ db, practitionerId: practitioner.id })
    expect(await reads.courses()).toEqual([
      expect.objectContaining({
        id: course.id,
        provider: "NASW",
        subjectCategories: ["ethics", "boundaries"],
        title: "Ethics 101",
      }),
    ])
    expect(await reads.creditsForLicense(license.id)).toEqual([
      expect.objectContaining({
        courseId: course.id,
        creditedCategories: ["ethics"],
      }),
    ])
    expect(await reads.certificateFor(course.id)).toEqual({
      status: "no-certificate",
    })
  })

  it("links the certificate to the Course", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })

    const course = await logCourse({
      certificate: { blobPathname: "certificates/ethics.pdf" },
      course: { ...ethicsCourse, subjectCategories: [] },
      db,
      practitionerId: practitioner.id,
    })

    expect(
      await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).certificateFor(course.id),
    ).toEqual({ blobPathname: "certificates/ethics.pdf", status: "ok" })
  })

  it("counts a Course toward the Massachusetts cap by its Approving Body, whoever its Provider is", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    const license = await insertLicense({
      db,
      values: {
        licenseType: "LICSW",
        practitionerId: practitioner.id,
        state: "MA",
      },
    })

    await logCourse({
      course: {
        ...ethicsCourse,
        approvingBody: "APA",
        hours: 10,
        provider: "Boston Trauma Institute",
      },
      db,
      practitionerId: practitioner.id,
    })

    const creditRows = await forPractitioner({
      db,
      practitionerId: practitioner.id,
    }).creditsForLicense(license.id)
    expect(
      summarizeLicenseFromRows({
        creditRows,
        license,
        today: new Date("2025-07-01T00:00:00.000Z"),
      }),
    ).toMatchObject({
      approvingBodyCapProgress: [
        { creditedHours: 10, limitHours: 7.5, satisfied: false },
      ],
      totalCreditedHours: 7.5,
    })
  })

  it("doesn't take the Approving Body from the Provider", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    const license = await insertLicense({
      db,
      values: { practitionerId: practitioner.id },
    })

    await logCourse({
      course: { ...ethicsCourse, provider: "APA" },
      db,
      practitionerId: practitioner.id,
    })

    expect(
      await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).creditsForLicense(license.id),
    ).toEqual([expect.objectContaining({ approvingBody: null })])
  })

  it("rolls back the Course when evaluation fails", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    await insertLicense({ db, values: { practitionerId: practitioner.id } })
    vi.mocked(evaluateCourse).mockImplementationOnce(() => {
      throw new Error("engine bug")
    })

    await expect(
      logCourse({
        certificate: { blobPathname: "certificates/lost.pdf" },
        course: { ...ethicsCourse, subjectCategories: ["ethics"] },
        db,
        practitionerId: practitioner.id,
      }),
    ).rejects.toThrow("engine bug")

    expect(
      await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).courses(),
    ).toEqual([])
  })
})
