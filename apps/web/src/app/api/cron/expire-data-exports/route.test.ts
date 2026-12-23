import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { GET } from "./route"

const { captureException, del, error, list } = vi.hoisted(() => ({
  captureException: vi.fn(),
  del: vi.fn(),
  error: vi.fn(),
  list: vi.fn(),
}))

vi.mock("server-only", () => ({}))

vi.mock("@repo/env/app", () => ({ env: { CRON_SECRET: "cron_test" } }))

vi.mock("@repo/env/blob", () => ({
  env: { BLOB_PRIVATE_READ_WRITE_TOKEN: "blob_private_test" },
}))

vi.mock("@vercel/blob", () => ({ del, list }))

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

const exportBlob = ({
  pathname,
  uploadedAt,
}: {
  readonly pathname: string
  readonly uploadedAt: string
}) => ({ pathname, uploadedAt: new Date(uploadedAt) })

const requestWith = (authorization?: string): Request =>
  new Request("https://app.test/api/cron/expire-data-exports", {
    headers: authorization ? { authorization } : {},
    method: "GET",
  })

const authorized = (): Promise<Response> => GET(requestWith("Bearer cron_test"))

describe("GET /api/cron/expire-data-exports", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ["Date"] })
    for (const mock of [captureException, del, error, list]) {
      mock.mockReset()
    }
    list.mockResolvedValue({ blobs: [], hasMore: false })
    del.mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("rejects a request without the cron bearer token", async () => {
    const response = await GET(requestWith())

    expect(response.status).toBe(401)
    expect(list).not.toHaveBeenCalled()
  })

  it("rejects a request with the wrong cron bearer token", async () => {
    const response = await GET(requestWith("Bearer nope"))

    expect(response.status).toBe(401)
    expect(list).not.toHaveBeenCalled()
  })

  it("deletes an export older than the link lifetime and keeps one still inside it, listing only data exports", async () => {
    list.mockResolvedValueOnce({
      blobs: [
        exportBlob({
          pathname: "data-exports/expired.json",
          uploadedAt: "2026-12-07T12:59:59.999Z",
        }),
        exportBlob({
          pathname: "data-exports/fresh.json",
          uploadedAt: "2026-12-07T13:00:00.000Z",
        }),
      ],
      hasMore: false,
    })

    const response = await authorized()

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      deleted: 1,
      failed: 0,
      scanned: 2,
    })
    expect(list).toHaveBeenCalledWith(
      expect.objectContaining({
        prefix: "data-exports/",
        token: "blob_private_test",
      }),
    )
    expect(del).toHaveBeenCalledOnce()
    expect(del).toHaveBeenCalledWith("data-exports/expired.json", {
      token: "blob_private_test",
    })
  })

  it("follows the list cursor until the last page", async () => {
    list
      .mockResolvedValueOnce({
        blobs: [
          exportBlob({
            pathname: "data-exports/page-1.json",
            uploadedAt: "2026-12-01T00:00:00.000Z",
          }),
        ],
        cursor: "cursor-2",
        hasMore: true,
      })
      .mockResolvedValueOnce({
        blobs: [
          exportBlob({
            pathname: "data-exports/page-2.json",
            uploadedAt: "2026-12-01T00:00:00.000Z",
          }),
        ],
        hasMore: false,
      })

    const response = await authorized()

    await expect(response.json()).resolves.toEqual({
      deleted: 2,
      failed: 0,
      scanned: 2,
    })
    expect(list).toHaveBeenCalledTimes(2)
    expect(list).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ cursor: undefined }),
    )
    expect(list).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ cursor: "cursor-2", prefix: "data-exports/" }),
    )
  })

  it("reports a failed delete and carries on with the rest", async () => {
    list.mockResolvedValueOnce({
      blobs: [
        exportBlob({
          pathname: "data-exports/broken.json",
          uploadedAt: "2026-12-01T00:00:00.000Z",
        }),
        exportBlob({
          pathname: "data-exports/fine.json",
          uploadedAt: "2026-12-01T00:00:00.000Z",
        }),
      ],
      hasMore: false,
    })
    del.mockRejectedValueOnce(new Error("blob store down"))

    const response = await authorized()

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      deleted: 1,
      failed: 1,
      scanned: 2,
    })
    expect(del).toHaveBeenLastCalledWith("data-exports/fine.json", {
      token: "blob_private_test",
    })
    expect(error).toHaveBeenCalledOnce()
    expect(captureException).toHaveBeenCalledOnce()
  })

  it("returns 500 and reports when listing the store throws", async () => {
    list.mockRejectedValueOnce(new Error("blob store down"))

    const response = await authorized()

    expect(response.status).toBe(500)
    expect(captureException).toHaveBeenCalledOnce()
  })
})
