/**
 * Slugs a Practitioner may not claim, because an app route or a literal
 * marketing route already shadows the `/[userSlug]` dynamic segment there.
 */
export const RESERVED_SLUGS = [
  "about",
  "admin",
  "api",
  "contact",
  "forgot-password",
  "legal",
  "onboarding",
  "posts",
  "pricing",
  "profile",
  "reset-password",
  "settings",
  "sign-in",
  "sign-up",
] as const satisfies ReadonlyArray<string>

export const isReservedSlug = (value: string): boolean =>
  (RESERVED_SLUGS as ReadonlyArray<string>).includes(value)
