import type { users } from "../../schema"

/** The `users` mirror row. The BetterAuth `user` becomes it in phase 6. */
export type Practitioner = typeof users.$inferSelect
