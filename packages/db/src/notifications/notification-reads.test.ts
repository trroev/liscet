import { sql } from "drizzle-orm"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { notificationLog } from "../schema"
import type { TestDatabaseHandle } from "../testing/create-test-database"
import { createTestDatabase } from "../testing/create-test-database"
import { insertLicense, insertPractitioner } from "../testing/fixtures"
import {
  activeLicensesWithPractitioner,
  notificationLogged,
} from "./notification-reads"
import { recordNotification } from "./record-notification"

describe("notification reads", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  describe("activeLicensesWithPractitioner", () => {
    it("pages through every Active License with its Practitioner joined", async () => {
      const { db } = testDatabase
      const ada = await insertPractitioner({ db })
      const grace = await insertPractitioner({ db })
      const adaLicense = await insertLicense({
        db,
        values: { practitionerId: ada.id },
      })
      const graceLicense = await insertLicense({
        db,
        values: { practitionerId: grace.id },
      })
      await insertLicense({
        db,
        values: { practitionerId: grace.id, status: "revoked" },
      })

      const firstPage = await activeLicensesWithPractitioner({
        db,
        limit: 1,
        offset: 0,
      })
      const secondPage = await activeLicensesWithPractitioner({
        db,
        limit: 1,
        offset: 1,
      })
      const thirdPage = await activeLicensesWithPractitioner({
        db,
        limit: 1,
        offset: 2,
      })

      const seen = [...firstPage, ...secondPage].map((license) => ({
        id: license.id,
        practitionerEmail: license.practitioner.email,
      }))
      expect(seen).toHaveLength(2)
      expect(seen).toEqual(
        expect.arrayContaining([
          { id: adaLicense.id, practitionerEmail: ada.email },
          { id: graceLicense.id, practitionerEmail: grace.email },
        ])
      )
      expect(thirdPage).toEqual([])
    })
  })

  describe("notificationLogged", () => {
    it("matches a logged notification by Practitioner, License and type", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const license = await insertLicense({
        db,
        values: { practitionerId: practitioner.id },
      })
      await db.insert(notificationLog).values({
        licenseId: license.id,
        notificationType: "renewal-30d",
        practitionerId: practitioner.id,
        sentAt: new Date("2026-12-01T14:00:00.000Z"),
        sentForDate: new Date("2026-12-01"),
      })

      const base = {
        db,
        licenseId: license.id,
        practitionerId: practitioner.id,
      }
      expect(
        await notificationLogged({ ...base, notificationType: "renewal-30d" })
      ).toBe(true)
      expect(
        await notificationLogged({ ...base, notificationType: "renewal-7d" })
      ).toBe(false)
    })

    it("narrows to one calendar day when given a sentForDate", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const license = await insertLicense({
        db,
        values: { practitionerId: practitioner.id },
      })
      await db.insert(notificationLog).values({
        licenseId: license.id,
        notificationType: "category-shortfall",
        practitionerId: practitioner.id,
        sentAt: new Date("2026-12-01T14:00:00.000Z"),
        sentForDate: new Date("2026-12-01"),
      })

      const base = {
        db,
        licenseId: license.id,
        notificationType: "category-shortfall",
        practitionerId: practitioner.id,
      } as const
      expect(
        await notificationLogged({ ...base, sentForDate: "2026-12-01" })
      ).toBe(true)
      expect(
        await notificationLogged({ ...base, sentForDate: "2026-12-02" })
      ).toBe(false)
    })

    it("matches a notification recorded for the same calendar day", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const license = await insertLicense({
        db,
        values: { practitionerId: practitioner.id },
      })
      const base = {
        db,
        licenseId: license.id,
        notificationType: "category-shortfall",
        practitionerId: practitioner.id,
      } as const

      await recordNotification({
        ...base,
        sentAt: new Date("2026-12-02T03:00:00.000Z"),
        sentForDate: "2026-12-01",
      })

      expect(
        await notificationLogged({ ...base, sentForDate: "2026-12-01" })
      ).toBe(true)
      expect(
        await notificationLogged({ ...base, sentForDate: "2026-12-02" })
      ).toBe(false)
    })

    it("matches a calendar day Payload wrote in a non-UTC session", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const license = await insertLicense({
        db,
        values: { practitionerId: practitioner.id },
      })

      await db.execute(sql`SET TIME ZONE 'America/Denver'`)
      try {
        await db.execute(sql`
          INSERT INTO notification_log
            (practitioner_id, license_id, notification_type, sent_at, sent_for_date)
          VALUES
            (${practitioner.id}, ${license.id}, 'category-shortfall', now(), '2026-12-01')
        `)

        expect(
          await notificationLogged({
            db,
            licenseId: license.id,
            notificationType: "category-shortfall",
            practitionerId: practitioner.id,
            sentForDate: "2026-12-01",
          })
        ).toBe(true)
      } finally {
        await db.execute(sql`SET TIME ZONE 'UTC'`)
      }
    })
  })
})
