import type { License } from "@repo/db/types/License"
import type { LicenseOptionValue } from "~/lib/license-options"

export type LicenseView = {
  id: string
  state: License["state"]
  licenseType: string
  licenseNumber: string
  status: License["status"]
  issuedAt: string
  expiresAt: string
}

export type LicensesData = {
  licenses: Array<LicenseView>
}

export type UpdateLicenseInput = {
  licenseId: string
  expiresAt: string
}

export type AddLicenseInput = {
  licenseOption: LicenseOptionValue
  licenseNumber: string
  issuedAt: string
  expiresAt: string
}
