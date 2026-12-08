import { and, asc, eq } from "drizzle-orm"
import { licenses } from "../schema"
import type { Database } from "../types/Database"
import type { License } from "../types/License"

/**
 * One page of the ids of every License, across all Practitioners, that a Rule
 * Set's `(state, licenseType)` pair covers, whatever its status. Feeds the
 * reevaluate script, which acts for the system rather than a Practitioner.
 */
export const licenseIdsForRuleSet = async ({
  db,
  state,
  licenseType,
  limit,
  offset,
}: Readonly<{
  db: Database
  state: License["state"]
  licenseType: string
  limit: number
  offset: number
}>): Promise<Array<string>> => {
  const rows = await db
    .select({ id: licenses.id })
    .from(licenses)
    .where(
      and(eq(licenses.state, state), eq(licenses.licenseType, licenseType))
    )
    .orderBy(asc(licenses.id))
    .limit(limit)
    .offset(offset)
  return rows.map(({ id }) => id)
}
