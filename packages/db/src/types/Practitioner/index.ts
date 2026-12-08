import type { users } from "../../schema"

/** The Payload `users` mirror row. The BetterAuth `user` becomes it in phase 6. */
export type Practitioner = typeof users.$inferSelect
