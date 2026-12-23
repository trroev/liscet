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
] as const satisfies readonly string[]

export const isReservedSlug = (value: string): boolean =>
  (RESERVED_SLUGS as readonly string[]).includes(value)
