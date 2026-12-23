import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

describe("formatLongDate", () => {
  const originalTz = process.env.TZ

  beforeEach(() => {
    process.env.TZ = "America/New_York"
    vi.resetModules()
  })

  afterEach(() => {
    process.env.TZ = originalTz
  })

  it("formats in UTC so the server and a US browser show the same day", async () => {
    const { formatLongDate } = await import("./format-long-date")

    expect(formatLongDate(new Date("2027-01-08T02:00:00.000Z"))).toBe(
      "January 8, 2027",
    )
  })
})
