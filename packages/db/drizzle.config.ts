import { defineConfig } from "drizzle-kit"

export default defineConfig({
  schema: "./src/schema/auth.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
  // Payload still owns the domain tables until the Drizzle baseline (#159).
  tablesFilter: ["user", "session", "account", "verification"],
})
