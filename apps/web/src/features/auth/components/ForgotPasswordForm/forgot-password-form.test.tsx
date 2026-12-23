// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest"

import {
  authErrorHandler,
  captureAuthRequestBodies,
  HttpResponse,
  http,
  server,
} from "@repo/testing/msw"
import { renderWithProviders, userEvent } from "@repo/testing/render"
import { cleanup, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

const { ForgotPasswordForm } = await import("./forgot-password-form")

const SENT_CONFIRMATION = /If an account exists for chef@example.com/u

afterEach(() => {
  server.events.removeAllListeners()
  cleanup()
})

describe("ForgotPasswordForm", () => {
  it("requests a reset link that returns to the reset page, then confirms without revealing whether the account exists", async () => {
    server.use(
      http.post("/api/auth/request-password-reset", () =>
        HttpResponse.json({ status: true }),
      ),
    )
    const bodies = captureAuthRequestBodies({
      server,
      path: "request-password-reset",
    })
    const user = userEvent.setup()

    renderWithProviders(<ForgotPasswordForm />)

    await user.type(screen.getByLabelText("Email"), "chef@example.com")
    await user.click(screen.getByRole("button", { name: "Email me a link" }))

    expect(await screen.findByText(SENT_CONFIRMATION)).toBeInTheDocument()
    await waitFor(() => {
      expect(bodies).toEqual([
        { email: "chef@example.com", redirectTo: "/reset-password" },
      ])
    })
    expect(screen.queryByLabelText("Email")).not.toBeInTheDocument()
  })

  it("shows the server error and keeps the form when the request fails", async () => {
    server.use(
      authErrorHandler({
        path: "request-password-reset",
        status: 500,
        body: { code: "INTERNAL_SERVER_ERROR", message: "boom" },
      }),
    )
    const user = userEvent.setup()

    renderWithProviders(<ForgotPasswordForm />)

    await user.type(screen.getByLabelText("Email"), "chef@example.com")
    await user.click(screen.getByRole("button", { name: "Email me a link" }))

    expect(await screen.findByText("boom")).toBeInTheDocument()
    expect(screen.getByLabelText("Email")).toBeInTheDocument()
  })
})
