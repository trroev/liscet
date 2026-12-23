import type { TestDatabaseHandle } from "../testing/create-test-database"

import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { createTestDatabase } from "../testing/create-test-database"
import { insertPractitioner } from "../testing/fixtures"
import { practitionerById, slugTaken } from "./lookups"

describe("Practitioner lookups", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  describe("practitionerById", () => {
    it("returns the Practitioner with the BetterAuth user id", async () => {
      const { db } = testDatabase
      await insertPractitioner({ db })
      const practitioner = await insertPractitioner({ db })

      const found = await practitionerById({
        db,
        practitionerId: practitioner.id,
      })

      expect(found?.id).toBe(practitioner.id)
    })

    it("returns null when no Practitioner has the id", async () => {
      const found = await practitionerById({
        db: testDatabase.db,
        practitionerId: "ba-unknown",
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
        false,
      )
    })
  })
})
