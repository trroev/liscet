import { env } from "@repo/env/database"
import { createLogger } from "@repo/logger"
import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import { schema } from "../schema"

const log = createLogger({ name: "db.pool" })

const pool = new Pool({ connectionString: env.DATABASE_URL })

pool.on("error", (error: Error & { code?: string }) => {
  log
    .withMetadata({ code: error.code, reason: error.message })
    .warn("idle Postgres connection closed")
})

export const db = drizzle({ client: pool, schema })
