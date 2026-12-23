import "server-only"

import type { DashboardData, LicenseSummaryView } from "./types"

import { db } from "@repo/db/client"
import { summarizeLicenseFromRows } from "@repo/db/evaluation"
import { forPractitioner } from "@repo/db/practitioner"

export const getDashboardData = async (
  practitionerId: string,
  today: Date,
): Promise<DashboardData> => {
  const data = forPractitioner({ db, practitionerId })
  const [activeLicenses, courses] = await Promise.all([
    data.activeLicenses(),
    data.courses(),
  ])

  const licenses = await Promise.all(
    activeLicenses.map(async (license): Promise<LicenseSummaryView> => {
      const creditRows = await data.creditsForLicense(license.id)
      return {
        id: license.id,
        licenseNumber: license.licenseNumber,
        licenseType: license.licenseType,
        state: license.state,
        summary: summarizeLicenseFromRows({ creditRows, license, today }),
      }
    }),
  )

  return { hasCourses: courses.length > 0, licenses }
}
