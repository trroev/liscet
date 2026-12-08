import type { SeedTarget } from "@repo/db-seed/types"

const DEFAULT_POSTGRES_PORT = "5432"
const NEON_POOLER_SUFFIX = "-pooler"

/**
 * Identifies the database a connection string points at: host, port and
 * database name, ignoring credentials and query options. Neon serves one
 * endpoint at both `ep-…-pooler.<region>` (pooled) and `ep-….<region>`
 * (direct), so the `-pooler` suffix is dropped. Returns `null` for a string
 * that is not a URL.
 */
const databaseIdentity = (connectionString: string): string | null => {
  if (!URL.canParse(connectionString)) {
    return null
  }
  const url = new URL(connectionString)
  const [endpoint = "", ...domain] = url.hostname.toLowerCase().split(".")
  const host = [
    endpoint.endsWith(NEON_POOLER_SUFFIX)
      ? endpoint.slice(0, -NEON_POOLER_SUFFIX.length)
      : endpoint,
    ...domain,
  ].join(".")
  return `${host}:${url.port || DEFAULT_POSTGRES_PORT}${url.pathname}`
}

const targetsProductionDatabase = ({
  databaseUrl,
  productionDatabaseUrl,
}: SeedTarget): boolean => {
  const production =
    productionDatabaseUrl === null
      ? null
      : databaseIdentity(productionDatabaseUrl)
  const target = databaseIdentity(databaseUrl)
  return production === null || target === null || target === production
}

/**
 * Guard the seeder against ever touching a production database.
 *
 * On Vercel, both production *and* preview builds run with `NODE_ENV=production`,
 * so `NODE_ENV` alone cannot distinguish them. `VERCEL_ENV` does: it is
 * `"production"` for the production deploy and `"preview"` for branch previews.
 * A preview whose Neon branch was not provisioned falls back to the production
 * `DATABASE_URL`, so the target database is checked as well.
 *
 * The seeder is refused when:
 *  - it is the real Vercel production deploy (`VERCEL_ENV === "production"`),
 *  - `NODE_ENV` is `"production"` outside a Vercel preview (a local safety net
 *    so a hand-run `NODE_ENV=production pnpm seed` still aborts), or
 *  - the target is the production database, or either connection string
 *    cannot be read (it fails closed: the target must be proven not to be
 *    production).
 */
export const assertSeedable = (target: SeedTarget): void => {
  const vercelEnv = process.env.VERCEL_ENV
  const isVercelProduction = vercelEnv === "production"
  const isVercelPreview = vercelEnv === "preview"
  const isProductionNodeEnv = process.env.NODE_ENV === "production"

  if (isVercelProduction || (isProductionNodeEnv && !isVercelPreview)) {
    throw new Error(
      "db-seed must not run in production — refusing to execute against a production database."
    )
  }

  if (targetsProductionDatabase(target)) {
    throw new Error(
      "db-seed refuses to run: DATABASE_URL is the production database, or the production database could not be resolved to rule it out."
    )
  }
}
