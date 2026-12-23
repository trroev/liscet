#!/usr/bin/env node
//
// Apply pending Postgres migrations before a deploy serves traffic. drizzle-kit
// owns every table (`packages/db/drizzle`). Invoked via `pnpm migrate`, which
// loads env through dotenvx; the Vercel build command calls it before the build
// so a production deploy migrates first.
//
// Preview deploys run the build command too — point them at a separate database
// (e.g. a Neon branch) so a preview build never migrates the production schema.

import { spawnSync } from "node:child_process"

const main = () => {
  if (!process.env.DATABASE_URL) {
    process.stderr.write("DATABASE_URL is not set — cannot run migrations.\n")
    process.exit(1)
  }

  const result = spawnSync(
    "pnpm",
    ["--filter", "@repo/db", "exec", "drizzle-kit", "migrate"],
    { stdio: "inherit" },
  )
  if (result.status !== 0) {
    process.stderr.write(
      `Drizzle migrations failed (exit ${result.status ?? 1}).\n`,
    )
    process.exit(result.status ?? 1)
  }

  process.stdout.write("\nMigrations applied.\n")
}

main()
