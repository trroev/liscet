import "@testing-library/jest-dom/vitest"
import { renderWithProviders, userEvent } from "@repo/testing/render"
import { cleanup, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { SetPasswordDialog } from "./set-password-dialog"

// @vitest-environment jsdom

const { setPassword, nav } = vi.hoisted(() => ({
  setPassword: vi.fn(),
  nav: { refresh: vi.fn() },
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: nav.refresh }),
}))

vi.mock("../../actions/set-password", () => ({ setPassword }))

const openDialog = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("button", { name: "Set password" }))
  return within(await screen.findByRole("dialog"))
}

const fillAndSubmit = async ({
  user,
  dialog,
  newPassword,
  confirmPassword,
}: {
  user: ReturnType<typeof userEvent.setup>
  dialog: ReturnType<typeof within>
  newPassword: string
  confirmPassword: string
}): Promise<void> => {
  await user.type(dialog.getByLabelText("New password"), newPassword)
  await user.type(dialog.getByLabelText("Confirm password"), confirmPassword)
  await user.click(dialog.getByRole("button", { name: "Set password" }))
}

describe("SetPasswordDialog", () => {
  beforeEach(() => {
    setPassword.mockReset()
    nav.refresh.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("should block submission when the passwords differ", async () => {
    const user = userEvent.setup()
    renderWithProviders(<SetPasswordDialog />)

    const dialog = await openDialog(user)
    await fillAndSubmit({
      user,
      dialog,
      newPassword: "hunter2222",
      confirmPassword: "hunter3333",
    })

    expect(
      await dialog.findByText("Passwords do not match.")
    ).toBeInTheDocument()
    expect(setPassword).not.toHaveBeenCalled()
  })

  it("should surface a server error", async () => {
    setPassword.mockResolvedValueOnce({
      status: "error",
      message: "This account already has a password.",
    })
    const user = userEvent.setup()
    renderWithProviders(<SetPasswordDialog />)

    const dialog = await openDialog(user)
    await fillAndSubmit({
      user,
      dialog,
      newPassword: "hunter2222",
      confirmPassword: "hunter2222",
    })

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "This account already has a password."
    )
    expect(nav.refresh).not.toHaveBeenCalled()
  })

  it("should refresh the route but stay open when no answer comes back", async () => {
    setPassword.mockRejectedValueOnce(new TypeError("Failed to fetch"))
    const user = userEvent.setup()
    renderWithProviders(<SetPasswordDialog />)

    const dialog = await openDialog(user)
    await fillAndSubmit({
      user,
      dialog,
      newPassword: "hunter2222",
      confirmPassword: "hunter2222",
    })

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Check before trying again."
    )
    expect(nav.refresh).toHaveBeenCalledOnce()
  })

  it("should set the password, close the dialog and refresh the route", async () => {
    setPassword.mockResolvedValueOnce({ status: "success", data: undefined })
    const user = userEvent.setup()
    renderWithProviders(<SetPasswordDialog />)

    const dialog = await openDialog(user)
    await fillAndSubmit({
      user,
      dialog,
      newPassword: "hunter2222",
      confirmPassword: "hunter2222",
    })

    await waitFor(() => {
      expect(setPassword).toHaveBeenCalledWith({ newPassword: "hunter2222" })
    })
    await waitFor(() => {
      expect(nav.refresh).toHaveBeenCalled()
    })
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    })
  })
})
