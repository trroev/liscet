import { afterAll, beforeAll, describe, expect, it } from "vitest"
import type { TestDatabaseHandle } from "../testing/create-test-database"
import { createTestDatabase } from "../testing/create-test-database"
import { insertPractitioner } from "../testing/fixtures"
import type { Practitioner } from "../types/Practitioner"
import { practitionerByBetterAuthId } from "./lookups"
import { setDeletedAt } from "./set-deleted-at"

describe("setDeletedAt", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  const deletedAtOf = async ({
    betterAuthId,
  }: Practitioner): Promise<Date | null | undefined> =>
    (
      await practitionerByBetterAuthId({
        betterAuthId: betterAuthId ?? "",
        db: testDatabase.db,
      })
    )?.deletedAt

  it("marks only the given Practitioner for deletion, then clears the mark", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({ db })
    const bystander = await insertPractitioner({ db })
    const deletedAt = new Date("2026-12-08T12:00:00.000Z")

    await setDeletedAt({ db, deletedAt, practitionerId: practitioner.id })

    expect(await deletedAtOf(practitioner)).toEqual(deletedAt)
    expect(await deletedAtOf(bystander)).toBeNull()

    await setDeletedAt({ db, deletedAt: null, practitionerId: practitioner.id })

    expect(await deletedAtOf(practitioner)).toBeNull()
  })
})
