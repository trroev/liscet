import type { TestDatabaseHandle } from "../testing/create-test-database"

import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { forPractitioner } from "../practitioner/for-practitioner"
import { practitionerById } from "../practitioner/lookups"
import { createTestDatabase } from "../testing/create-test-database"
import { insertCourse, insertPractitioner } from "../testing/fixtures"
import {
  practitionersDueForPurge,
  purgePractitioner,
} from "./practitioner-purge"

const CUTOFF = new Date("2026-11-08T13:00:00.000Z")
const PAST_CUTOFF = new Date("2026-11-01T12:00:00.000Z")
const INSIDE_GRACE = new Date("2026-11-20T12:00:00.000Z")

describe("practitionersDueForPurge", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  it("returns only Practitioners deleted on or before the cutoff, with their certificate pathnames", async () => {
    const { db } = testDatabase
    const due = await insertPractitioner({
      db,
      values: { deletedAt: PAST_CUTOFF },
    })
    const dueAtCutoff = await insertPractitioner({
      db,
      values: { deletedAt: CUTOFF },
    })
    await insertPractitioner({ db, values: { deletedAt: INSIDE_GRACE } })
    const active = await insertPractitioner({ db })
    await insertCourse({
      db,
      values: {
        certificateBlobPathname: "certificates/a.pdf",
        practitionerId: due.id,
      },
    })
    await insertCourse({
      db,
      values: {
        certificateBlobPathname: "certificates/b.pdf",
        practitionerId: due.id,
      },
    })
    await insertCourse({ db, values: { practitionerId: due.id } })
    await insertCourse({
      db,
      values: {
        certificateBlobPathname: "certificates/active.pdf",
        practitionerId: active.id,
      },
    })

    const page = await practitionersDueForPurge({
      cutoff: CUTOFF,
      db,
      limit: 10,
    })

    expect(page).toHaveLength(2)
    expect(page).toEqual(
      expect.arrayContaining([
        {
          certificatePathnames: expect.arrayContaining([
            "certificates/a.pdf",
            "certificates/b.pdf",
          ]),
          practitionerId: due.id,
        },
        { certificatePathnames: [], practitionerId: dueAtCutoff.id },
      ]),
    )
    expect(
      page.find(({ practitionerId }) => practitionerId === due.id)
        ?.certificatePathnames,
    ).toHaveLength(2)
  })

  it("pages through due Practitioners after the last id of the previous page", async () => {
    const { db } = testDatabase
    const earlyCutoff = new Date("2026-01-01T00:00:00.000Z")
    const deletedAt = new Date("2025-12-01T00:00:00.000Z")
    const first = await insertPractitioner({ db, values: { deletedAt } })
    const second = await insertPractitioner({ db, values: { deletedAt } })
    const expectedIds = [first.id, second.id].sort()

    const firstPage = await practitionersDueForPurge({
      cutoff: earlyCutoff,
      db,
      limit: 1,
    })
    const secondPage = await practitionersDueForPurge({
      after: firstPage[0]?.practitionerId,
      cutoff: earlyCutoff,
      db,
      limit: 1,
    })
    const lastPage = await practitionersDueForPurge({
      after: secondPage[0]?.practitionerId,
      cutoff: earlyCutoff,
      db,
      limit: 1,
    })

    expect(
      [...firstPage, ...secondPage].map(({ practitionerId }) => practitionerId),
    ).toEqual(expectedIds)
    expect(lastPage).toEqual([])
  })
})

describe("purgePractitioner", () => {
  let testDatabase: TestDatabaseHandle

  beforeAll(async () => {
    testDatabase = await createTestDatabase()
  })

  afterAll(async () => {
    await testDatabase.close()
  })

  it("deletes a due Practitioner and, by cascade, their Courses", async () => {
    const { db } = testDatabase
    const practitioner = await insertPractitioner({
      db,
      values: { deletedAt: PAST_CUTOFF },
    })
    await insertCourse({ db, values: { practitionerId: practitioner.id } })

    const isPurged = await purgePractitioner({
      cutoff: CUTOFF,
      db,
      practitionerId: practitioner.id,
    })

    expect(isPurged).toBe(true)
    expect(
      await practitionerById({ db, practitionerId: practitioner.id }),
    ).toBeNull()
    expect(
      await forPractitioner({ db, practitionerId: practitioner.id }).courses(),
    ).toEqual([])
  })

  it("leaves a Practitioner who cancelled deletion or is inside the grace period", async () => {
    const { db } = testDatabase
    const cancelled = await insertPractitioner({ db })
    const inGrace = await insertPractitioner({
      db,
      values: { deletedAt: INSIDE_GRACE },
    })

    for (const { id } of [cancelled, inGrace]) {
      expect(
        await purgePractitioner({ cutoff: CUTOFF, db, practitionerId: id }),
      ).toBe(false)
      expect(await practitionerById({ db, practitionerId: id })).not.toBeNull()
    }
  })
})
