import { describe, expect, it } from "vitest"

import { certificateKind, certificatePathname } from "./certificate-upload"

const ID = "0b9e7c1e-3f2a-4c1d-9a7b-5e6f7a8b9c0d"

describe("certificatePathname", () => {
  it.each([
    ["application/pdf", "pdf"],
    ["image/jpeg", "jpg"],
    ["image/png", "png"],
    ["image/webp", "webp"],
  ])(
    "names a %s certificate by id with a .%s extension",
    (contentType, ext) => {
      expect(certificatePathname({ contentType, id: ID })).toBe(
        `certificates/${ID}.${ext}`,
      )
    },
  )

  it("falls back to a neutral extension for an unexpected type", () => {
    expect(
      certificatePathname({ contentType: "application/octet-stream", id: ID }),
    ).toBe(`certificates/${ID}.bin`)
  })
})

describe("certificateKind", () => {
  it.each([
    ["certificates/abc.pdf", "pdf"],
    ["certificates/abc.png", "image"],
    ["Screenshot 2026-11-10 at 10.40.49\u202fAM-xNRx.JPG", "image"],
    ["certificates/abc.webp", "image"],
    ["certificates/abc.bin", "other"],
  ])("reads %s as %s", (pathname, kind) => {
    expect(certificateKind(pathname)).toBe(kind)
  })
})
