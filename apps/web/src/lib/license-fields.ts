import { z } from "zod"
import { LICENSE_OPTION_VALUES } from "./license-options"

/** The License fields a Practitioner enters at onboarding or when adding one. */
export const licenseFields = {
  expiresAt: z.iso.date("Enter a valid expiration date."),
  issuedAt: z.iso.date("Enter a valid issue date."),
  licenseNumber: z.string().trim().min(1, "Enter your license number."),
  licenseOption: z.enum(
    LICENSE_OPTION_VALUES,
    "Select a state and license type."
  ),
}

export const isExpiryAfterIssue = (data: {
  expiresAt: string
  issuedAt: string
}): boolean => Date.parse(data.expiresAt) > Date.parse(data.issuedAt)

export const EXPIRY_AFTER_ISSUE_ERROR: {
  message: string
  path: Array<string>
} = {
  message: "Expiration date must be after the issue date.",
  path: ["expiresAt"],
}
