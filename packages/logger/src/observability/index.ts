import * as Sentry from "@sentry/nextjs"

export function captureException(exception: unknown): string {
  // Under a plain `tsx` script (raw Node ESM, not the Next runtime) the SDK is
  // never initialized, so its methods are absent. Telemetry is fire-and-forget:
  // no-op rather than crash the operation being instrumented.
  if (typeof Sentry.captureException !== "function") {
    return ""
  }
  return Sentry.captureException(exception)
}

type LicenseContext = {
  readonly state: string
  readonly licenseType: string
}

type ScopeSentryArgs = {
  /**
   * Canonical Practitioner (`users` row) id. `null` clears the user; omit
   * the key to leave the current user untouched.
   */
  readonly practitionerId?: string | null
  /**
   * License dimension for the current scope. `null` clears it; omit the key to
   * leave the current context untouched.
   */
  readonly license?: LicenseContext | null
}

/**
 * The single helper for attaching practitioner identity and license context to
 * Sentry. Shared by the client `SentryUser` and the server-action wrapper so
 * identity/context resolution is never inlined per call site.
 * Sets only the keys provided, so a caller can scope the user, the license, or
 * both.
 */
export function scopeSentry({
  practitionerId,
  license,
}: ScopeSentryArgs): void {
  if (practitionerId !== undefined && typeof Sentry.setUser === "function") {
    Sentry.setUser(practitionerId === null ? null : { id: practitionerId })
  }
  if (license !== undefined && typeof Sentry.setContext === "function") {
    Sentry.setContext(
      "license",
      license === null
        ? null
        : { licenseType: license.licenseType, state: license.state }
    )
  }
}
