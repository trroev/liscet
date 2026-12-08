const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu

/** Guards caller-supplied ids before they reach a `uuid` column, which would throw. */
export const isUuid = (value: string): boolean => UUID_RE.test(value)
