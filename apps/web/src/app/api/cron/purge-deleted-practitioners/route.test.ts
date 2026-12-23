import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { GET } from "./route"

const {
  captureException,
  del,
  error,
  list,
  practitionersDueForPurge,
  purgePractitioner,
} = vi.hoisted(() => ({
  captureException: vi.fn(),
  del: vi.fn(),
  error: vi.fn(),
  list: vi.fn(),
  practitionersDueForPurge: vi.fn(),
  purgePractitioner: vi.fn(),
}))

vi.mock("server-only", () => ({}))

vi.mock("@repo/env/app", () => ({ env: { CRON_SECRET: "cron_test" } }))

vi.mock("@repo/env/blob", () => ({
  env: { BLOB_PRIVATE_READ_WRITE_TOKEN: "blob_private_test" },
}))

vi.mock("@vercel/blob", () => ({ del, list }))

vi.mock("@repo/db/client", () => ({ db: {} }))

vi.mock("@repo/db/practitioner-purge", () => ({
  practitionersDueForPurge,
  purgePractitioner,
}))

vi.mock("@repo/logger/observability", () => ({ captureException }))

vi.mock("@repo/logger", () => {
  const chain = {
    error,
    info: vi.fn(),
    withError: () => chain,
    withMetadata: () => chain,
  }
  return { createLogger: () => chain }
})

const NOW = new Date("2026-12-08T13:00:00.000Z")
const CUTOFF = new Date("2026-11-08T13:00:00.000Z")

const requestWith = (authorization?: string): Request =>
  new Request("https://app.test/api/cron/purge-deleted-practitioners", {
    headers: authorization ? { authorization } : {},
    method: "GET",
  })

const authorized = (): Promise<Response> => GET(requestWith("Bearer cron_test"))

describe("GET /api/cron/purge-deleted-practitioners", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ["Date"] })
    for (const mock of [
      captureException,
      del,
      error,
      list,
      practitionersDueForPurge,
      purgePractitioner,
    ]) {
      mock.mockReset()
    }
    list.mockResolvedValue({ blobs: [], hasMore: false })
    practitionersDueForPurge.mockResolvedValue([])
    purgePractitioner.mockResolvedValue(true)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("rejects a request without the cron bearer token", async () => {
    const response = await GET(requestWith())

    expect(response.status).toBe(401)
    expect(practitionersDueForPurge).not.toHaveBeenCalled()
  })

  it("rejects a request with the wrong cron bearer token", async () => {
    const response = await GET(requestWith("Bearer nope"))

    expect(response.status).toBe(401)
    expect(practitionersDueForPurge).not.toHaveBeenCalled()
  })

  it("deletes a due Practitioner's certificates with the private token, then their row", async () => {
    practitionersDueForPurge.mockResolvedValueOnce([
      {
        certificatePathnames: ["certificates/a.pdf", "certificates/b.pdf"],
        practitionerId: "practitioner-1",
      },
    ])

    const response = await authorized()

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      failed: 0,
      purged: 1,
      scanned: 1,
      skipped: 0,
    })
    expect(practitionersDueForPurge).toHaveBeenCalledWith(
      expect.objectContaining({ cutoff: CUTOFF }),
    )
    expect(del).toHaveBeenCalledWith(
      ["certificates/a.pdf", "certificates/b.pdf"],
      { token: "blob_private_test" },
    )
    expect(purgePractitioner).toHaveBeenCalledWith(
      expect.objectContaining({
        cutoff: CUTOFF,
        practitionerId: "practitioner-1",
      }),
    )
    expect(del.mock.invocationCallOrder[0]).toBeLessThan(
      purgePractitioner.mock.invocationCallOrder[0] ?? 0,
    )
  })

  it("deletes a due Practitioner's data exports, across every list page, with their certificates before their row", async () => {
    practitionersDueForPurge.mockResolvedValueOnce([
      {
        certificatePathnames: ["certificates/a.pdf"],
        practitionerId: "practitioner-1",
      },
    ])
    list
      .mockResolvedValueOnce({
        blobs: [{ pathname: "data-exports/practitioner-1/export-x.json" }],
        cursor: "cursor-2",
        hasMore: true,
      })
      .mockResolvedValueOnce({
        blobs: [{ pathname: "data-exports/practitioner-1/export-y.json" }],
        hasMore: false,
      })

    const response = await authorized()

    await expect(response.json()).resolves.toEqual({
      failed: 0,
      purged: 1,
      scanned: 1,
      skipped: 0,
    })
    expect(list).toHaveBeenNthCalledWith(1, {
      cursor: undefined,
      prefix: "data-exports/practitioner-1/",
      token: "blob_private_test",
    })
    expect(list).toHaveBeenNthCalledWith(2, {
      cursor: "cursor-2",
      prefix: "data-exports/practitioner-1/",
      token: "blob_private_test",
    })
    expect(del).toHaveBeenCalledWith(
      [
        "certificates/a.pdf",
        "data-exports/practitioner-1/export-x.json",
        "data-exports/practitioner-1/export-y.json",
      ],
      { token: "blob_private_test" },
    )
    expect(del.mock.invocationCallOrder[0]).toBeLessThan(
      purgePractitioner.mock.invocationCallOrder[0] ?? 0,
    )
  })

  it("skips the blob delete for a Practitioner without certificates or data exports, and counts one who cancelled as skipped", async () => {
    practitionersDueForPurge.mockResolvedValueOnce([
      { certificatePathnames: [], practitionerId: "no-certificates" },
      { certificatePathnames: [], practitionerId: "cancelled" },
    ])
    purgePractitioner.mockResolvedValueOnce(true).mockResolvedValueOnce(false)

    const response = await authorized()

    await expect(response.json()).resolves.toEqual({
      failed: 0,
      purged: 1,
      scanned: 2,
      skipped: 1,
    })
    expect(del).not.toHaveBeenCalled()
  })

  it("reports a Practitioner whose certificate and export delete fails, keeps their row, and carries on with the rest", async () => {
    practitionersDueForPurge.mockResolvedValueOnce([
      {
        certificatePathnames: ["certificates/a.pdf"],
        practitionerId: "broken",
      },
      { certificatePathnames: ["certificates/b.pdf"], practitionerId: "fine" },
    ])
    list.mockResolvedValueOnce({
      blobs: [{ pathname: "data-exports/broken/export-x.json" }],
      hasMore: false,
    })
    del.mockRejectedValueOnce(new Error("blob store down"))

    const response = await authorized()

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      failed: 1,
      purged: 1,
      scanned: 2,
      skipped: 0,
    })
    expect(del).toHaveBeenNthCalledWith(
      1,
      ["certificates/a.pdf", "data-exports/broken/export-x.json"],
      { token: "blob_private_test" },
    )
    expect(purgePractitioner).toHaveBeenCalledTimes(1)
    expect(purgePractitioner).toHaveBeenCalledWith(
      expect.objectContaining({ practitionerId: "fine" }),
    )
    expect(error).toHaveBeenCalledOnce()
    expect(captureException).toHaveBeenCalledOnce()
  })

  it("counts a Practitioner whose data exports cannot be listed as failed, keeps their row, and carries on", async () => {
    practitionersDueForPurge.mockResolvedValueOnce([
      { certificatePathnames: [], practitionerId: "broken" },
      { certificatePathnames: [], practitionerId: "fine" },
    ])
    list.mockRejectedValueOnce(new Error("blob store down"))

    const response = await authorized()

    await expect(response.json()).resolves.toEqual({
      failed: 1,
      purged: 1,
      scanned: 2,
      skipped: 0,
    })
    expect(purgePractitioner).toHaveBeenCalledTimes(1)
    expect(purgePractitioner).toHaveBeenCalledWith(
      expect.objectContaining({ practitionerId: "fine" }),
    )
    expect(captureException).toHaveBeenCalledOnce()
  })

  it("reads the next page after the last id of a full page", async () => {
    const fullPage = Array.from({ length: 100 }, (_, index) => ({
      certificatePathnames: [],
      practitionerId: `practitioner-${String(index).padStart(3, "0")}`,
    }))
    practitionersDueForPurge.mockResolvedValueOnce(fullPage)

    await authorized()

    expect(practitionersDueForPurge).toHaveBeenCalledTimes(2)
    expect(practitionersDueForPurge).toHaveBeenLastCalledWith(
      expect.objectContaining({ after: "practitioner-099" }),
    )
  })

  it("returns 500 and reports when reading due Practitioners throws", async () => {
    practitionersDueForPurge.mockRejectedValueOnce(new Error("db down"))

    const response = await authorized()

    expect(response.status).toBe(500)
    expect(captureException).toHaveBeenCalledOnce()
  })
})
