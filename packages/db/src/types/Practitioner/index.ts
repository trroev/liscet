import type { user } from "../../schema"

/** The BetterAuth `user` row, which is the Practitioner. */
export type Practitioner = typeof user.$inferSelect
