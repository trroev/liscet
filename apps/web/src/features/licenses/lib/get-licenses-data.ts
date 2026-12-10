import "server-only"

import { db } from "@repo/db/client"
import { forPractitioner } from "@repo/db/practitioner"
import { toLicenseView } from "./to-license-view"
import type { LicensesData } from "./types"

export const getLicensesData = async (
  practitionerId: string
): Promise<LicensesData> => {
  const licenses = await forPractitioner({ db, practitionerId }).licenses()

  return { licenses: licenses.map(toLicenseView) }
}
