export const DEFAULT_REDACT_PATHS = [
  "password",
  "token",
  "authorization",
  "cookie",
  '["set-cookie"]',
  "secret",
  "*.password",
  "*.token",
  "*.authorization",
  "*.cookie",
  '*["set-cookie"]',
  "*.secret",
] as const satisfies readonly string[]

export const mergeRedactPaths = (extra: readonly string[] = []): string[] => [
  ...DEFAULT_REDACT_PATHS,
  ...extra,
]
