import { eq } from "drizzle-orm"
import { users } from "../schema"
import type { Database } from "../types/Database"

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
  await db
    .update(users)
    .set({ deletedAt, updatedAt: new Date() })
    .where(eq(users.id, practitionerId))
}
