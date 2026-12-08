import { readFileSync } from "node:fs"
import { generateDrizzleJson, generateMigration } from "drizzle-kit/api"
import { describe, expect, it } from "vitest"
import { schema } from "./index"

type Journal = Readonly<{ entries: ReadonlyArray<Readonly<{ idx: number }>> }>

const migrationsDir = new URL("../../drizzle/", import.meta.url)

const readJson = <T>(relativePath: string): T =>
  JSON.parse(readFileSync(new URL(relativePath, migrationsDir), "utf8"))

const latestSnapshot = (): ReturnType<typeof generateDrizzleJson> => {
  const { entries } = readJson<Journal>("meta/_journal.json")
  const latest = entries.at(-1)
  if (latest === undefined) {
    throw new Error("drizzle/meta/_journal.json lists no migrations")
  }
  return readJson(`meta/${String(latest.idx).padStart(4, "0")}_snapshot.json`)
}

describe("migrations", () => {
  it("cover every table in the schema, so drizzle-kit generate has nothing to add", async () => {
    const pending = await generateMigration(
      latestSnapshot(),
      generateDrizzleJson(schema)
    )

    expect(
      pending,
      "The schema has changes no migration covers. Run `pnpm --filter @repo/db db:generate` and commit the result."
    ).toEqual([])
  })
})
