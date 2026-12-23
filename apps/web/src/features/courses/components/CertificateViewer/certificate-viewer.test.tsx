import "@testing-library/jest-dom/vitest"
import { userEvent } from "@repo/testing/render"
import { cleanup, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { CertificateViewer } from "./certificate-viewer"

// @vitest-environment jsdom

const { getCertificateUrl } = vi.hoisted(() => ({
  getCertificateUrl: vi.fn(),
}))

vi.mock("../../actions/get-certificate-url", () => ({ getCertificateUrl }))

describe("CertificateViewer", () => {
  beforeEach(() => {
    getCertificateUrl.mockReset()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it("shows an image certificate in a dialog, with a new-tab fallback", async () => {
    getCertificateUrl.mockResolvedValueOnce({
      data: {
        kind: "image",
        url: "https://blob.test/certificates/a.png?sig=1",
      },
      status: "success",
    })
    const user = userEvent.setup()
    render(<CertificateViewer courseId="course-1" />)

    await user.click(screen.getByRole("button", { name: "View certificate" }))

    const dialog = await screen.findByRole("dialog", { name: "Certificate" })
    expect(getCertificateUrl).toHaveBeenCalledWith("course-1")
    expect(
      within(dialog).getByRole("img", { name: "Certificate" }),
    ).toHaveAttribute("src", "https://blob.test/certificates/a.png?sig=1")
    expect(
      within(dialog).getByRole("link", { name: "Open in new tab" }),
    ).toHaveAttribute("href", "https://blob.test/certificates/a.png?sig=1")
  })

  it("embeds a PDF certificate in the dialog", async () => {
    getCertificateUrl.mockResolvedValueOnce({
      data: { kind: "pdf", url: "https://blob.test/certificates/a.pdf?sig=1" },
      status: "success",
    })
    const user = userEvent.setup()
    render(<CertificateViewer courseId="course-1" />)

    await user.click(screen.getByRole("button", { name: "View certificate" }))

    const dialog = await screen.findByRole("dialog", { name: "Certificate" })
    expect(within(dialog).getByTitle("Certificate")).toHaveAttribute(
      "data",
      "https://blob.test/certificates/a.pdf?sig=1",
    )
  })

  it("surfaces an error message on failure", async () => {
    getCertificateUrl.mockResolvedValueOnce({
      message: "Certificate not found.",
      status: "error",
    })
    const user = userEvent.setup()
    render(<CertificateViewer courseId="course-1" />)

    await user.click(screen.getByRole("button", { name: "View certificate" }))

    expect(
      await screen.findByText("Certificate not found."),
    ).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })
})
