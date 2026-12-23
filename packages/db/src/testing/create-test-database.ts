import type { PgliteDatabase } from "drizzle-orm/pglite"
import type { Schema } from "../schema"

import { PGlite } from "@electric-sql/pglite"
import { generateDrizzleJson, generateMigration } from "drizzle-kit/api"
import { drizzle } from "drizzle-orm/pglite"

import { schema } from "../schema"

export type TestDb = PgliteDatabase<Schema>

export type TestDatabaseHandle = {
  readonly db: TestDb
  readonly close: () => Promise<void>
}

export const createTestDatabase = async (): Promise<TestDatabaseHandle> => {
  const client = new PGlite()
  const statements = await generateMigration(
    generateDrizzleJson({}),
    generateDrizzleJson(schema),
  )
  for (const statement of statements) {
    await client.exec(statement)
  }
  return {
    db: drizzle({ client, schema }),
    close: () => client.close(),
  }
}
