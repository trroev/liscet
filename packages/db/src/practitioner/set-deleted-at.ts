import type { Database } from "../types/Database"

import { eq } from "drizzle-orm"

import { user } from "../schema"

/**
 * Set, or with `null` clear, the soft-delete mark on a Practitioner. The id
 * must be the signed-in Practitioner's own.
 */
export const setDeletedAt = async ({
  db,
  practitionerId,
  deletedAt,
}: Readonly<{
  db: Database
  practitionerId: string
  deletedAt: Date | null
}>): Promise<void> => {
  await db.update(user).set({ deletedAt }).where(eq(user.id, practitionerId))
}
