import * as auth from "./auth"
import * as domain from "./domain"

export const schema = { ...auth, ...domain }

export type Schema = typeof schema

// biome-ignore lint/performance/noReExportAll: drizzle-kit reads the tables from this file and writes DROP TABLE for any that a hand-kept list misses
export * from "./auth"
// biome-ignore lint/performance/noReExportAll: drizzle-kit reads the tables from this file and writes DROP TABLE for any that a hand-kept list misses
export * from "./domain"
