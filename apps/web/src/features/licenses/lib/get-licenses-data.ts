import "server-only"

import { db } from "@repo/db/client"
import { forPractitioner } from "@repo/db/practitioner"
import { toLicenseView } from "./to-license-view"
import type { LicensesData } from "./types"

/**
 * Read every license a practitioner holds — regardless of status — for the
 * license management screen. Sorted soonest-expiring first so the most urgent
 * renewal surfaces at the top.
 */
export const getLicensesData = async (
  practitionerId: string
): Promise<LicensesData> => {
  const licenses = await forPractitioner({ db, practitionerId }).licenses()

  return { licenses: licenses.map(toLicenseView) }
}
