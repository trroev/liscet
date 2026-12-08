import { describe, expect, it, vi } from "vitest"
import { practitionerData } from "./practitioner-data"

const makePayload = () => {
  const find = vi.fn(() => Promise.resolve({ docs: [{ id: "doc-1" }] }))
  return { find }
}

const buildAccessor = (req?: unknown) => {
  const payload = makePayload()
  const accessor = practitionerData({
    payload: payload as never,
    practitionerId: "user-1",
    req: req as never,
  })
  return { accessor, find: payload.find }
}

describe("practitionerData", () => {
  it("scopes active licenses to the practitioner and active status", async () => {
    const { accessor, find } = buildAccessor()
    const docs = await accessor.activeLicenses()
    expect(docs).toEqual([{ id: "doc-1" }])
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "licenses",
        overrideAccess: true,
        where: {
          and: [
            { practitioner: { equals: "user-1" } },
            { status: { equals: "active" } },
          ],
        },
      })
    )
  })

  it("scopes courses to the practitioner, newest-completion first", async () => {
    const { accessor, find } = buildAccessor()
    await accessor.courses()
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "courses",
        overrideAccess: true,
        sort: "-completedAt",
        where: { practitioner: { equals: "user-1" } },
      })
    )
  })

  it("threads the request into reads when supplied", async () => {
    const req = { transactionID: "tx-1" }
    const { accessor, find } = buildAccessor(req)
    await accessor.courses()
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ req }))
  })
})
