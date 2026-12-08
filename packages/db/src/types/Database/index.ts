import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"
import type { Schema } from "../../schema"

/**
 * Any Drizzle handle over the full schema: the shared `pg` client, a PGlite
 * test database, or a transaction opened on either.
 */
export type Database = PgDatabase<PgQueryResultHKT, Schema>
