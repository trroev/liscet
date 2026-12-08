import type { License } from "@repo/db/types/License"
import type { LicenseView } from "./types"

export const toLicenseView = (license: License): LicenseView => ({
  expiresAt: license.expiresAt.toISOString(),
  id: license.id,
  issuedAt: license.issuedAt.toISOString(),
  licenseNumber: license.licenseNumber,
  licenseType: license.licenseType,
  state: license.state,
  status: license.status,
})
