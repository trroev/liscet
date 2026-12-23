import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { getScheduledHardDeleteDate } from "./deletion-schedule"

describe("getScheduledHardDeleteDate", () => {
  const originalTz = process.env.TZ

  beforeEach(() => {
    process.env.TZ = "America/New_York"
  })

  afterEach(() => {
    process.env.TZ = originalTz
  })

  it("adds exactly 30 days even when a US browser crosses a DST change", () => {
    const deletedAt = new Date("2026-10-10T23:30:00.000Z")

    expect(getScheduledHardDeleteDate({ deletedAt }).toISOString()).toBe(
      "2026-11-09T23:30:00.000Z",
    )
  })
})
