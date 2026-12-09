import { forPractitioner } from "@repo/db/practitioner"
import { user } from "@repo/db/schema"
import type { TestDatabaseHandle, TestDb } from "@repo/db/testing"
import { createTestDatabase } from "@repo/db/testing"
import { SEED_PRACTITIONERS } from "@repo/db-seed/fixtures"
import type { SeedAuth } from "@repo/db-seed/types"
import { eq } from "drizzle-orm"
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest"
import { seed } from "./index"

const PRODUCTION_ABORT_PATTERN = /must not run in production/iu
const PRODUCTION_DATABASE_PATTERN = /production database/iu

const PRODUCTION_DATABASE_URL = "postgres://owner:secret@db.example.com/liscet"

const localTarget = {
  databaseUrl: "postgres://postgres:postgres@localhost:5432/liscet",
  productionDatabaseUrl: PRODUCTION_DATABASE_URL,
}

const COURSE_COUNT = SEED_PRACTITIONERS.reduce(
  (sum, practitioner) => sum + practitioner.courses.length,
  0
)

/** Signs up like BetterAuth, which creates the `user` row. */
const buildAuth = (db: TestDb): SeedAuth => ({
  api: {
    signUpEmail: vi.fn(async ({ body }) => {
      await db.insert(user).values({
        email: body.email,
        id: `auth-${body.email}`,
        name: body.name,
      })
      return {}
    }),
  },
})

describe("seed", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("hard-aborts with a clear error when NODE_ENV is production", async () => {
    vi.stubEnv("VERCEL_ENV", "")
    vi.stubEnv("NODE_ENV", "production")
    const auth = buildAuth(testDatabase.db)

    await expect(
      seed({ auth, db: testDatabase.db, target: localTarget })
    ).rejects.toThrow(PRODUCTION_ABORT_PATTERN)
    expect(auth.api.signUpEmail).not.toHaveBeenCalled()
  })

  it("refuses the production database before signing anyone up", async () => {
    const auth = buildAuth(testDatabase.db)

    await expect(
      seed({
        auth,
        db: testDatabase.db,
        target: {
          databaseUrl: PRODUCTION_DATABASE_URL,
          productionDatabaseUrl: PRODUCTION_DATABASE_URL,
        },
      })
    ).rejects.toThrow(PRODUCTION_DATABASE_PATTERN)
    expect(auth.api.signUpEmail).not.toHaveBeenCalled()
  })

  it("creates every fixture and evaluates its credits, then is idempotent", async () => {
    const { db } = testDatabase
    const auth = buildAuth(db)

    const first = await seed({ auth, db, target: localTarget })

    expect(first).toEqual({
      coursesCreated: COURSE_COUNT,
      coursesSkipped: 0,
      licensesCreated: SEED_PRACTITIONERS.length,
      licensesSkipped: 0,
      practitionersCreated: SEED_PRACTITIONERS.length,
      practitionersSkipped: 0,
    })

    const [ca] = await db
      .select()
      .from(user)
      .where(eq(user.email, "seed-ca@liscet.dev"))
    expect(ca?.timezone).toBe("America/Los_Angeles")
    const reads = forPractitioner({ db, practitionerId: ca?.id ?? "" })
    const [caLicense] = await reads.licenses()
    expect(caLicense).toMatchObject({
      coTelehealthRegistrationIsRegistered: true,
      licenseNumber: "CA-LCSW-100001",
    })
    const caCredits = await reads.creditsForLicense(caLicense?.id ?? "")
    expect(caCredits).toHaveLength(3)
    expect(caCredits).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ creditedCategories: ["telehealth"] }),
      ])
    )

    vi.mocked(auth.api.signUpEmail).mockClear()
    const second = await seed({ auth, db, target: localTarget })

    expect(second).toEqual({
      coursesCreated: 0,
      coursesSkipped: COURSE_COUNT,
      licensesCreated: 0,
      licensesSkipped: SEED_PRACTITIONERS.length,
      practitionersCreated: 0,
      practitionersSkipped: SEED_PRACTITIONERS.length,
    })
    expect(auth.api.signUpEmail).not.toHaveBeenCalled()
  })
})
