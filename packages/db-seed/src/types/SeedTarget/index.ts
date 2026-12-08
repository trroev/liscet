/**
 * The database the seeder is about to write to, and the production database it
 * must never write to. `productionDatabaseUrl` is `null` when production's
 * connection string could not be resolved, which the guard treats as unsafe.
 */
export type SeedTarget = {
  readonly databaseUrl: string
  readonly productionDatabaseUrl: string | null
}
