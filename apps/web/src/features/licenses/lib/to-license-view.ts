import type { License } from "@repo/db/types/License"
import { DEFAULT_RENEWAL_CYCLE_MONTHS } from "./renewal-cycle"
import type { LicenseView } from "./types"

type DateValue = Date | string

/**
 * Accepts string dates as well as `Date`s while `update-license` still returns
 * a Payload License; narrow to the `@repo/db` row once that write moves (#159).
 */
type LicenseSource = Pick<
  License,
  "id" | "licenseNumber" | "licenseType" | "state" | "status"
> &
  Readonly<{
    expiresAt: DateValue
    issuedAt: DateValue
    renewalCycleMonths?: number | null
  }>

const toIso = (value: DateValue): string => new Date(value).toISOString()

export const toLicenseView = (license: LicenseSource): LicenseView => ({
  expiresAt: toIso(license.expiresAt),
  id: license.id,
  issuedAt: toIso(license.issuedAt),
  licenseNumber: license.licenseNumber,
  licenseType: license.licenseType,
  renewalCycleMonths:
    license.renewalCycleMonths ?? DEFAULT_RENEWAL_CYCLE_MONTHS,
  state: license.state,
  status: license.status,
})
