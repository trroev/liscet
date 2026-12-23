import { afterEach, describe, expect, it, vi } from "vitest"

import { assertSeedable } from "./index"

const PRODUCTION_ABORT_PATTERN = /must not run in production/iu
const PRODUCTION_DATABASE_PATTERN = /production database/iu

const PRODUCTION_DATABASE_URL =
  "postgresql://owner:secret@ep-calm-sky-123456-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require"
const PREVIEW_DATABASE_URL =
  "postgresql://owner:secret@ep-quiet-lake-654321-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require"

const previewTarget = {
  databaseUrl: PREVIEW_DATABASE_URL,
  productionDatabaseUrl: PRODUCTION_DATABASE_URL,
}

describe("assertSeedable", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("allows a Vercel preview on its own database even when NODE_ENV is production", () => {
    vi.stubEnv("VERCEL_ENV", "preview")
    vi.stubEnv("NODE_ENV", "production")

    expect(() => assertSeedable(previewTarget)).not.toThrow()
  })

  it("refuses a Vercel preview that falls back to the production database", () => {
    vi.stubEnv("VERCEL_ENV", "preview")
    vi.stubEnv("NODE_ENV", "production")

    expect(() =>
      assertSeedable({
        databaseUrl: PRODUCTION_DATABASE_URL,
        productionDatabaseUrl: PRODUCTION_DATABASE_URL,
      }),
    ).toThrow(PRODUCTION_DATABASE_PATTERN)
  })

  it("refuses the production database through its direct (unpooled) endpoint", () => {
    vi.stubEnv("VERCEL_ENV", "preview")

    expect(() =>
      assertSeedable({
        databaseUrl:
          "postgres://other:creds@EP-CALM-SKY-123456.us-east-2.aws.neon.tech:5432/neondb",
        productionDatabaseUrl: PRODUCTION_DATABASE_URL,
      }),
    ).toThrow(PRODUCTION_DATABASE_PATTERN)
  })

  it("allows another database on the production host", () => {
    vi.stubEnv("VERCEL_ENV", "")
    vi.stubEnv("NODE_ENV", "development")

    expect(() =>
      assertSeedable({
        databaseUrl: "postgres://postgres:postgres@localhost:5432/liscet_dev",
        productionDatabaseUrl:
          "postgres://postgres:postgres@localhost:5432/liscet",
      }),
    ).not.toThrow()
  })

  it("refuses when the production database cannot be resolved", () => {
    vi.stubEnv("VERCEL_ENV", "preview")

    expect(() =>
      assertSeedable({
        databaseUrl: PREVIEW_DATABASE_URL,
        productionDatabaseUrl: null,
      }),
    ).toThrow(PRODUCTION_DATABASE_PATTERN)
  })

  it("refuses the Vercel production deploy", () => {
    vi.stubEnv("VERCEL_ENV", "production")
    vi.stubEnv("NODE_ENV", "production")

    expect(() => assertSeedable(previewTarget)).toThrow(
      PRODUCTION_ABORT_PATTERN,
    )
  })

  it("refuses a local NODE_ENV=production run with no VERCEL_ENV", () => {
    vi.stubEnv("VERCEL_ENV", "")
    vi.stubEnv("NODE_ENV", "production")

    expect(() => assertSeedable(previewTarget)).toThrow(
      PRODUCTION_ABORT_PATTERN,
    )
  })

  it("allows local development against a local database", () => {
    vi.stubEnv("VERCEL_ENV", "")
    vi.stubEnv("NODE_ENV", "development")

    expect(() =>
      assertSeedable({
        databaseUrl: "postgres://postgres:postgres@localhost:5432/liscet",
        productionDatabaseUrl: PRODUCTION_DATABASE_URL,
      }),
    ).not.toThrow()
  })
})
