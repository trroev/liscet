import { describe, expect, it } from "vitest"

import { stateToTimezone } from "./state-to-timezone"

describe("stateToTimezone", () => {
  it("maps each license state to its IANA timezone", () => {
    expect(stateToTimezone("CA")).toBe("America/Los_Angeles")
    expect(stateToTimezone("MA")).toBe("America/New_York")
    expect(stateToTimezone("MI")).toBe("America/Detroit")
    expect(stateToTimezone("CT")).toBe("America/New_York")
  })
})
