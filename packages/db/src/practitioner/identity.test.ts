import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { notificationLogged } from "../notifications/notification-reads"
import { recordNotification } from "../notifications/record-notification"
import type {
  TestDatabaseHandle,
  TestDb,
} from "../testing/create-test-database"
import { createTestDatabase } from "../testing/create-test-database"
import {
  insertCourse,
  insertCourseCredit,
  insertLicense,
  insertPractitioner,
} from "../testing/fixtures"
import { forPractitioner } from "./for-practitioner"
import {
  deletePractitioner,
  linkPractitioner,
  updatePractitioner,
} from "./identity"
import { practitionerByBetterAuthId } from "./lookups"

describe("Practitioner identity writes", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  describe("linkPractitioner", () => {
    it("creates a Practitioner for a new identity", async () => {
      const { db } = testDatabase

      await linkPractitioner({
        betterAuthId: "ba-new",
        db,
        profile: {
          displayName: "Ada Lovelace",
          email: "ada@example.test",
          imageUrl: "https://example.test/ada.png",
        },
      })

      expect(
        await practitionerByBetterAuthId({ betterAuthId: "ba-new", db })
      ).toMatchObject({
        displayName: "Ada Lovelace",
        email: "ada@example.test",
        imageUrl: "https://example.test/ada.png",
      })
    })

    it("links an existing Practitioner with the same email", async () => {
      const { db } = testDatabase
      const existing = await insertPractitioner({
        db,
        values: {
          betterAuthId: null,
          email: "grace@example.test",
          imageUrl: "https://example.test/old.png",
        },
      })

      await linkPractitioner({
        betterAuthId: "ba-grace",
        db,
        profile: { displayName: "Grace Hopper", email: "grace@example.test" },
      })

      expect(
        await practitionerByBetterAuthId({ betterAuthId: "ba-grace", db })
      ).toMatchObject({
        displayName: "Grace Hopper",
        id: existing.id,
        imageUrl: "https://example.test/old.png",
        slug: existing.slug,
      })
    })
  })

  describe("updatePractitioner", () => {
    it("updates the linked Practitioner even when the email changes", async () => {
      const { db } = testDatabase
      const linked = await insertPractitioner({ db })
      const bystander = await insertPractitioner({ db })

      await updatePractitioner({
        betterAuthId: linked.betterAuthId ?? "",
        db,
        profile: {
          displayName: "Renamed",
          email: "renamed@example.test",
          imageUrl: null,
        },
      })

      expect(
        await practitionerByBetterAuthId({
          betterAuthId: linked.betterAuthId ?? "",
          db,
        })
      ).toMatchObject({
        displayName: "Renamed",
        email: "renamed@example.test",
        id: linked.id,
        imageUrl: null,
      })
      expect(
        await practitionerByBetterAuthId({
          betterAuthId: bystander.betterAuthId ?? "",
          db,
        })
      ).toMatchObject({
        displayName: bystander.displayName,
        email: bystander.email,
      })
    })

    it("links a Practitioner when none is linked yet", async () => {
      const { db } = testDatabase

      await updatePractitioner({
        betterAuthId: "ba-late",
        db,
        profile: { displayName: "Late Link", email: "late@example.test" },
      })

      expect(
        await practitionerByBetterAuthId({ betterAuthId: "ba-late", db })
      ).toMatchObject({ displayName: "Late Link", email: "late@example.test" })
    })
  })

  describe("deletePractitioner", () => {
    const insertOwnedRecords = async ({
      db,
      practitionerId,
    }: Readonly<{ db: TestDb; practitionerId: string }>) => {
      const license = await insertLicense({ db, values: { practitionerId } })
      const course = await insertCourse({
        db,
        values: { practitionerId, subjectCategories: ["ethics"] },
      })
      await insertCourseCredit({
        db,
        values: {
          courseId: course.id,
          creditedCategories: ["ethics"],
          licenseId: license.id,
        },
      })
      await recordNotification({
        db,
        licenseId: license.id,
        notificationType: "renewal-90d",
        practitionerId,
        sentAt: new Date("2026-12-01T12:00:00.000Z"),
        sentForDate: "2026-12-01",
      })
      return { course, license }
    }

    it("removes the Practitioner with their Licenses, Courses, Course Credits and notifications", async () => {
      const { db } = testDatabase
      const practitioner = await insertPractitioner({ db })
      const bystander = await insertPractitioner({ db })
      const { license } = await insertOwnedRecords({
        db,
        practitionerId: practitioner.id,
      })
      const kept = await insertOwnedRecords({
        db,
        practitionerId: bystander.id,
      })

      await deletePractitioner({
        betterAuthId: practitioner.betterAuthId ?? "",
        db,
      })

      expect(
        await practitionerByBetterAuthId({
          betterAuthId: practitioner.betterAuthId ?? "",
          db,
        })
      ).toBeNull()
      const gone = forPractitioner({ db, practitionerId: practitioner.id })
      expect(await gone.licenses()).toEqual([])
      expect(await gone.courses()).toEqual([])
      expect(
        await notificationLogged({
          db,
          licenseId: license.id,
          notificationType: "renewal-90d",
          practitionerId: practitioner.id,
        })
      ).toBe(false)

      const remaining = forPractitioner({ db, practitionerId: bystander.id })
      expect(await remaining.licenses()).toHaveLength(1)
      expect(await remaining.courses()).toHaveLength(1)
      expect(await remaining.creditsForLicense(kept.license.id)).toHaveLength(1)
      expect(
        await notificationLogged({
          db,
          licenseId: kept.license.id,
          notificationType: "renewal-90d",
          practitionerId: bystander.id,
        })
      ).toBe(true)
    })

    it("does nothing for an identity with no linked Practitioner", async () => {
      const { db } = testDatabase
      const bystander = await insertPractitioner({ db })

      await deletePractitioner({ betterAuthId: "ba-unlinked", db })

      expect(
        await practitionerByBetterAuthId({
          betterAuthId: bystander.betterAuthId ?? "",
          db,
        })
      ).not.toBeNull()
    })
  })
})
