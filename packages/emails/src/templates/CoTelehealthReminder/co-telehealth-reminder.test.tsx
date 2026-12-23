import { render } from "@react-email/components"
import { describe, expect, it } from "vitest"

import { CoTelehealthReminder } from "./co-telehealth-reminder"

const PROPS = {
  daysRemaining: 24,
  expiresAt: new Date("2027-01-03T00:00:00.000Z"),
  licenseType: "LCSW",
  notificationType: "co-telehealth-30d",
  practitionerName: "Trevor",
  state: "CA",
} as const

describe("CoTelehealthReminder", () => {
  it("shows the registration's expiration calendar date, not the day before in the License's timezone", async () => {
    const html = await render(<CoTelehealthReminder {...PROPS} />, {
      plainText: true,
    })

    expect(html).toContain("Expires January 3, 2027")
  })
})
