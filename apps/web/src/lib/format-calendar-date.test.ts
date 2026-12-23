import { describe, expect, it } from "vitest"

import { formatCalendarDate } from "./format-calendar-date"

describe("formatCalendarDate", () => {
  it("formats a UTC-midnight date in UTC, avoiding timezone drift", () => {
    expect(formatCalendarDate("2027-03-01T00:00:00.000Z")).toBe("Mar 1, 2027")
    expect(formatCalendarDate(new Date("2027-06-30T00:00:00.000Z"))).toBe(
      "Jun 30, 2027",
    )
  })
})
