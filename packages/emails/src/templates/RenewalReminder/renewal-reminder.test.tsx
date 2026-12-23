import { render } from "@react-email/components"
import { describe, expect, it } from "vitest"

import { RenewalReminder } from "./renewal-reminder"

describe("RenewalReminder", () => {
  it("shows the expiration calendar date, not the day before in the License's timezone", async () => {
    const html = await render(
      <RenewalReminder
        daysRemaining={24}
        expiresAt={new Date("2027-01-03T00:00:00.000Z")}
        licenseNumber="test-ct"
        licenseType="LICSW"
        notificationType="renewal-30d"
        practitionerName="Trevor"
        state="CT"
      />,
      { plainText: true },
    )

    expect(html).toContain("Expires January 3, 2027")
  })
})
