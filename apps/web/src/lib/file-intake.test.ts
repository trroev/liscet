import { describe, expect, it } from "vitest"

import { fileIntake } from "./file-intake"

const makeFile = ({
  bytes,
  name,
  type,
}: Readonly<{
  bytes: number
  name: string
  type: string
}>): File => {
  const file = new File(["x"], name, { type })
  Object.defineProperty(file, "size", { value: bytes })
  return file
}

const certificateSchema = fileIntake({
  maxBytes: 10 * 1024 * 1024,
  mimeTypes: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
  label: "certificate",
})

const avatarSchema = fileIntake({
  maxBytes: 5 * 1024 * 1024,
  mimeTypes: ["image/jpeg", "image/png", "image/webp"],
  label: "avatar",
})

const firstError = (result: {
  error?: { issues: readonly { message: string }[] }
}) => result.error?.issues[0]?.message

describe("fileIntake", () => {
  it("accepts a file within the size limit and allowlist", () => {
    const result = certificateSchema.safeParse(
      makeFile({ name: "cert.pdf", type: "application/pdf", bytes: 2048 })
    )
    expect(result.success).toBe(true)
  })

  it("rejects non-file inputs with a label-interpolated message", () => {
    const result = avatarSchema.safeParse("not a file")
    expect(result.success).toBe(false)
    expect(firstError(result)).toBe("Provide a valid avatar image.")
  })

  it("rejects empty files", () => {
    const result = avatarSchema.safeParse(
      makeFile({ name: "empty.png", type: "image/png", bytes: 0 })
    )
    expect(result.success).toBe(false)
    expect(firstError(result)).toBe("Provide a valid avatar image.")
  })

  it("rejects oversized files with the configured ceiling", () => {
    const result = avatarSchema.safeParse(
      makeFile({ name: "big.jpg", type: "image/jpeg", bytes: 6 * 1024 * 1024 })
    )
    expect(result.success).toBe(false)
    expect(firstError(result)).toBe("Avatar must be under 5 MB.")
  })

  it("rejects disallowed mime types", () => {
    const result = avatarSchema.safeParse(
      makeFile({ name: "evil.gif", type: "image/gif", bytes: 1024 })
    )
    expect(result.success).toBe(false)
    expect(firstError(result)).toBe(
      "Avatar must be a JPEG, PNG, or WebP image."
    )
  })

  it("derives a 'file' noun and pdf-inclusive list when not image-only", () => {
    const result = certificateSchema.safeParse(
      makeFile({ name: "evil.gif", type: "image/gif", bytes: 1024 })
    )
    expect(result.success).toBe(false)
    expect(firstError(result)).toBe(
      "Certificate must be a PDF, JPEG, PNG, or WebP file."
    )
  })

  it("interpolates the configured ceiling for the certificate label", () => {
    const result = certificateSchema.safeParse(
      makeFile({
        name: "big.pdf",
        type: "application/pdf",
        bytes: 11 * 1024 * 1024,
      })
    )
    expect(result.success).toBe(false)
    expect(firstError(result)).toBe("Certificate must be under 10 MB.")
  })
})
