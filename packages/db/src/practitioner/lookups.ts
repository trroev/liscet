import { eq } from "drizzle-orm"
import { user } from "../schema"
import type { Database } from "../types/Database"
import type { Practitioner } from "../types/Practitioner"

/**
 * The Practitioner with this BetterAuth user id. Callers must have verified the
 * BetterAuth session first, so the id is the signed-in identity's own.
 */
export const practitionerById = async ({
  db,
  practitionerId,
}: Readonly<{
  db: Database
  practitionerId: string
}>): Promise<Practitioner | null> => {
  const [practitioner] = await db
    .select()
    .from(user)
    .where(eq(user.id, practitionerId))
    .limit(1)
  return practitioner ?? null
}

/** Slugs are unique across every Practitioner, not scoped to one. */
export const slugTaken = async ({
  db,
  slug,
}: Readonly<{ db: Database; slug: string }>): Promise<boolean> => {
  const [row] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.slug, slug))
    .limit(1)
  return row !== undefined
}
