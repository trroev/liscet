import { eq } from "drizzle-orm"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { licenses } from "../schema"
import type { TestDatabaseHandle } from "./create-test-database"
import { createTestDatabase } from "./create-test-database"
import { insertLicense, insertPractitioner } from "./fixtures"

describe("test harness", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  it("inserts a License for a Practitioner and reads it back", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    const license = await insertLicense({
      db,
      values: {
        practitionerId: practitioner.id,
        state: "MI",
        licenseNumber: "4301-123456",
        renewalCycleMonths: 36,
        expiresAt: new Date("2028-03-31T00:00:00.000Z"),
      },
    })

    const [read] = await db
      .select()
      .from(licenses)
      .where(eq(licenses.id, license.id))

    expect(read).toMatchObject({
      practitionerId: practitioner.id,
      state: "MI",
      status: "active",
      licenseNumber: "4301-123456",
      renewalCycleMonths: 36,
      expiresAt: new Date("2028-03-31T00:00:00.000Z"),
    })
  })
})
