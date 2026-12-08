import { and, asc, eq } from "drizzle-orm"
import { licenses } from "../schema"
import type { Database, License } from "../types"

type ForPractitionerArgs = Readonly<{
  db: Database
  practitionerId: string
}>

export type PractitionerData = Readonly<{
  activeLicenses: () => Promise<Array<License>>
  licenses: () => Promise<Array<License>>
}>

/**
 * The single seam for reading a Practitioner's own records. Every query is
 * scoped by `practitionerId` here, so callers can never read another
 * Practitioner's rows.
 */
export const forPractitioner = ({
  db,
  practitionerId,
}: ForPractitionerArgs): PractitionerData => ({
  activeLicenses: () =>
    db
      .select()
      .from(licenses)
      .where(
        and(
          eq(licenses.practitionerId, practitionerId),
          eq(licenses.status, "active")
        )
      )
      .orderBy(asc(licenses.expiresAt)),

  licenses: () =>
    db
      .select()
      .from(licenses)
      .where(eq(licenses.practitionerId, practitionerId))
      .orderBy(asc(licenses.expiresAt)),
})
