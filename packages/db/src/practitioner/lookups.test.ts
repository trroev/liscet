import { afterAll, beforeAll, describe, expect, it } from "vitest"
import type { TestDatabaseHandle } from "../testing/create-test-database"
import { createTestDatabase } from "../testing/create-test-database"
import { insertPractitioner } from "../testing/fixtures"
import { practitionerByBetterAuthId, slugTaken } from "./lookups"

describe("Practitioner lookups", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  describe("practitionerByBetterAuthId", () => {
    it("returns the Practitioner linked to the BetterAuth id", async () => {
      const { db } = testDatabase
      await insertPractitioner({ db })
      const practitioner = await insertPractitioner({
        db,
        values: { betterAuthId: "ba-linked" },
      })

      const found = await practitionerByBetterAuthId({
        betterAuthId: "ba-linked",
        db,
      })

      expect(found?.id).toBe(practitioner.id)
    })

    it("returns null when no Practitioner is linked", async () => {
      const found = await practitionerByBetterAuthId({
        betterAuthId: "ba-unlinked",
        db: testDatabase.db,
      })

      expect(found).toBeNull()
    })
  })

  describe("slugTaken", () => {
    it("reports a slug held by any Practitioner as taken", async () => {
      const { db } = testDatabase
      await insertPractitioner({ db, values: { slug: "ada-lovelace" } })

      expect(await slugTaken({ db, slug: "ada-lovelace" })).toBe(true)
    })

    it("reports an unheld slug as free", async () => {
      expect(await slugTaken({ db: testDatabase.db, slug: "grace" })).toBe(
        false
      )
    })
  })
})
