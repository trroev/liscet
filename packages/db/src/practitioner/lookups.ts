import { eq } from "drizzle-orm"
import { users } from "../schema"
import type { Database } from "../types/Database"
import type { Practitioner } from "../types/Practitioner"

/**
 * The Practitioner linked to a BetterAuth user. Callers must have verified the
 * BetterAuth session first, so the id is the signed-in identity's own.
 */
export const practitionerByBetterAuthId = async ({
  db,
  betterAuthId,
}: Readonly<{
  db: Database
  betterAuthId: string
}>): Promise<Practitioner | null> => {
  const [practitioner] = await db
    .select()
    .from(users)
    .where(eq(users.betterAuthId, betterAuthId))
    .limit(1)
  return practitioner ?? null
}

/** Slugs are unique across every Practitioner, not scoped to one. */
export const slugTaken = async ({
  db,
  slug,
}: Readonly<{ db: Database; slug: string }>): Promise<boolean> => {
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.slug, slug))
    .limit(1)
  return row !== undefined
}
