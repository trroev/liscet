import { afterAll, beforeAll, describe, expect, it } from "vitest"
import type { TestDatabaseHandle } from "../testing/create-test-database"
import { createTestDatabase } from "../testing/create-test-database"
import { insertLicense, insertPractitioner } from "../testing/fixtures"
import { forPractitioner } from "./for-practitioner"

describe("forPractitioner", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  describe("licenses", () => {
    it("returns only the Practitioner's own Licenses, soonest-expiring first", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const other = await insertPractitioner({ db })
      const later = await insertLicense({
        db,
        values: {
          practitionerId: practitioner.id,
          expiresAt: new Date("2028-01-01T00:00:00.000Z"),
          status: "lapsed",
        },
      })
      const sooner = await insertLicense({
        db,
        values: {
          practitionerId: practitioner.id,
          expiresAt: new Date("2027-01-01T00:00:00.000Z"),
        },
      })
      await insertLicense({ db, values: { practitionerId: other.id } })

      const licenses = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).licenses()

      expect(licenses.map((license) => license.id)).toEqual([
        sooner.id,
        later.id,
      ])
    })
  })

  describe("activeLicenses", () => {
    it("returns only the Practitioner's own Active Licenses", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const other = await insertPractitioner({ db })
      const active = await insertLicense({
        db,
        values: { practitionerId: practitioner.id },
      })
      await insertLicense({
        db,
        values: { practitionerId: practitioner.id, status: "suspended" },
      })
      await insertLicense({ db, values: { practitionerId: other.id } })

      const licenses = await forPractitioner({
        db,
        practitionerId: practitioner.id,
      }).activeLicenses()

      expect(licenses.map((license) => license.id)).toEqual([active.id])
    })
  })
})
