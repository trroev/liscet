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

const { ResetPasswordForm } = await import("./reset-password-form")

const INVALID_LINK = /This password link is invalid or has expired/u

afterEach(() => {
  server.events.removeAllListeners()
  cleanup()
})

const fillPasswords = async ({
  user,
  newPassword,
  confirmPassword,
}: {
  user: ReturnType<typeof userEvent.setup>
  newPassword: string
  confirmPassword: string
}): Promise<void> => {
  await user.type(screen.getByLabelText("New password"), newPassword)
  await user.type(screen.getByLabelText("Confirm password"), confirmPassword)
  await user.click(screen.getByRole("button", { name: "Set password" }))
}

describe("ResetPasswordForm", () => {
  it("offers a new link instead of the form when there is no token", () => {
    renderWithProviders(<ResetPasswordForm error={null} token={null} />)

    expect(screen.getByText(INVALID_LINK)).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Request a new link" }),
    ).toHaveAttribute("href", "/forgot-password")
    expect(screen.queryByLabelText("New password")).not.toBeInTheDocument()
  })

  it("offers a new link when better-auth rejected the token on the way in", () => {
    renderWithProviders(
      <ResetPasswordForm error="INVALID_TOKEN" token={null} />,
    )

    expect(screen.getByText(INVALID_LINK)).toBeInTheDocument()
    expect(screen.queryByLabelText("New password")).not.toBeInTheDocument()
  })

  it("sets the password with the token, then points to sign-in", async () => {
    server.use(
      http.post("/api/auth/reset-password", () =>
        HttpResponse.json({ status: true }),
      ),
    )
    const bodies = captureAuthRequestBodies({ server, path: "reset-password" })
    const user = userEvent.setup()

    renderWithProviders(<ResetPasswordForm error={null} token="tok-123" />)
    await fillPasswords({
      user,
      newPassword: "hunter2222",
      confirmPassword: "hunter2222",
    })

    expect(
      await screen.findByRole("link", { name: "Sign in" }),
    ).toHaveAttribute("href", "/sign-in")
    await waitFor(() => {
      expect(bodies).toEqual([{ newPassword: "hunter2222", token: "tok-123" }])
    })
  })

  it("does not submit when the passwords differ", async () => {
    const bodies = captureAuthRequestBodies({ server, path: "reset-password" })
    const user = userEvent.setup()

    renderWithProviders(<ResetPasswordForm error={null} token="tok-123" />)
    await fillPasswords({
      user,
      newPassword: "hunter2222",
      confirmPassword: "hunter3333",
    })

    expect(
      await screen.findByText("Passwords do not match."),
    ).toBeInTheDocument()
    expect(bodies).toEqual([])
  })

  it("offers a new link when the token is rejected on submit", async () => {
    server.use(
      authErrorHandler({
        path: "reset-password",
        status: 400,
        body: { code: "INVALID_TOKEN", message: "Invalid token" },
      }),
    )
    const user = userEvent.setup()

    renderWithProviders(<ResetPasswordForm error={null} token="stale" />)
    await fillPasswords({
      user,
      newPassword: "hunter2222",
      confirmPassword: "hunter2222",
    })

    expect(await screen.findByText(INVALID_LINK)).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Request a new link" }),
    ).toHaveAttribute("href", "/forgot-password")
    expect(screen.queryByLabelText("New password")).not.toBeInTheDocument()
  })

  it("keeps the form and shows any other server error", async () => {
    server.use(
      authErrorHandler({
        path: "reset-password",
        status: 400,
        body: { code: "PASSWORD_TOO_LONG", message: "Password too long" },
      }),
    )
    const user = userEvent.setup()

    renderWithProviders(<ResetPasswordForm error={null} token="tok-123" />)
    await fillPasswords({
      user,
      newPassword: "hunter2222",
      confirmPassword: "hunter2222",
    })

    expect(await screen.findByText("Password is too long.")).toBeInTheDocument()
    expect(screen.getByLabelText("New password")).toBeInTheDocument()
  })
})
