import { evaluateCourse } from "@repo/rules-engine/evaluators/evaluateCourse"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import type { TestDatabaseHandle } from "../testing/create-test-database"
import { createTestDatabase } from "../testing/create-test-database"
import { insertCourse, insertPractitioner } from "../testing/fixtures"
import { completeOnboarding } from "./complete-onboarding"
import { forPractitioner } from "./for-practitioner"
import { practitionerByBetterAuthId } from "./lookups"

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

const firstLicense = {
  expiresAt: new Date("2027-03-31T00:00:00.000Z"),
  issuedAt: new Date("2024-04-01T00:00:00.000Z"),
  licenseNumber: "6801-123456",
  licenseType: "LMSW-C",
  state: "MI",
} as const

describe("completeOnboarding", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  const slugOf = async (betterAuthId: string | null): Promise<string | null> =>
    (
      await practitionerByBetterAuthId({
        betterAuthId: betterAuthId ?? "",
        db: testDatabase.db,
      })
    )?.slug ?? null

  it("sets the slug and creates the first License, credited", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({
      db,
      values: { slug: null },
    })
    const course = await insertCourse({
      db,
      values: {
        practitionerId: practitioner.id,
        subjectCategories: ["ethics"],
      },
    })

    const result = await completeOnboarding({
      db,
      license: firstLicense,
      practitionerId: practitioner.id,
      slug: "ada-lovelace",
    })

    expect(result).toEqual({
      license: expect.objectContaining({
        ...firstLicense,
        status: "active",
      }),
      status: "ok",
    })
    expect(await slugOf(practitioner.betterAuthId)).toBe("ada-lovelace")
    const reads = forPractitioner({ db, practitionerId: practitioner.id })
    const [license] = await reads.licenses()
    expect(await reads.creditsForLicense(license?.id ?? "")).toEqual([
      expect.objectContaining({ courseId: course.id }),
    ])
  })

  it("returns slug-taken and creates nothing when another Practitioner has the slug", async () => {
    const { db } = testDatabase
    await insertPractitioner({ db, values: { slug: "taken-slug" } })
    const practitioner = await insertPractitioner({
      db,
      values: { slug: null },
    })

    const result = await completeOnboarding({
      db,
      license: firstLicense,
      practitionerId: practitioner.id,
      slug: "taken-slug",
    })

    expect(result).toEqual({ status: "slug-taken" })
    expect(await slugOf(practitioner.betterAuthId)).toBeNull()
    expect(
      await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).licenses()
    ).toEqual([])
  })

  it("rolls back the slug and License when evaluation fails", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({
      db,
      values: { slug: null },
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
      completeOnboarding({
        db,
        license: firstLicense,
        practitionerId: practitioner.id,
        slug: "grace-hopper",
      })
    ).rejects.toThrow("engine bug")

    expect(await slugOf(practitioner.betterAuthId)).toBeNull()
    expect(
      await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).licenses()
    ).toEqual([])
  })
})
