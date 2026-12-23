import "@testing-library/jest-dom/vitest"
import type { ReactNode } from "react"
import type { LicenseView } from "../../lib/types"

import { userEvent } from "@repo/testing/render"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  COURSES_QUERY_KEY,
  DASHBOARD_QUERY_KEY,
  LICENSES_QUERY_KEY,
} from "~/lib/query-keys"
import { AddLicenseDialog } from "./add-license-dialog"

// @vitest-environment jsdom

const { addLicense } = vi.hoisted(() => ({ addLicense: vi.fn() }))

vi.mock("../../actions/add-license", () => ({ addLicense }))

const LICENSE_PICKER = /license type/iu

const heldMichigan = { licenseType: "LMSW-C", state: "MI" } as const

let queryClient: QueryClient

const renderDialog = (): void => {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({
    children,
  }: {
    children: ReactNode
  }): React.JSX.Element => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  render(<AddLicenseDialog heldLicenses={[heldMichigan]} />, { wrapper })
}

type User = ReturnType<typeof userEvent.setup>

const openDialog = async (user: User) => {
  await user.click(screen.getByRole("button", { name: "Add license" }))
  return within(await screen.findByRole("dialog"))
}

const fillLicense = async ({
  user,
  dialog,
}: {
  user: User
  dialog: ReturnType<typeof within>
}): Promise<void> => {
  await user.click(dialog.getByRole("combobox", { name: LICENSE_PICKER }))
  await user.click(
    await screen.findByRole("option", { name: "Connecticut — LICSW" }),
  )
  await user.type(dialog.getByLabelText("License number"), "LICSW-42")
  await user.type(dialog.getByLabelText("Issue date"), "2026-02-01")
  await user.type(dialog.getByLabelText("Expiration date"), "2028-01-31")
}

const created: LicenseView = {
  expiresAt: "2028-01-31T00:00:00.000Z",
  id: "license-2",
  issuedAt: "2026-02-01T00:00:00.000Z",
  licenseNumber: "LICSW-42",
  licenseType: "LICSW",
  state: "CT",
  status: "active",
}

beforeEach(() => {
  addLicense.mockReset()
})

afterEach(() => {
  cleanup()
})

describe("AddLicenseDialog", () => {
  it("does not offer a License the Practitioner already holds", async () => {
    const user = userEvent.setup()
    renderDialog()

    const dialog = await openDialog(user)
    await user.click(dialog.getByRole("combobox", { name: LICENSE_PICKER }))

    expect(
      await screen.findByRole("option", { name: "Connecticut — LICSW" }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("option", { name: "Michigan — LMSW-C" }),
    ).not.toBeInTheDocument()
  })

  it("adds the License, refreshes licenses, dashboard and courses, and closes", async () => {
    addLicense.mockResolvedValueOnce({ data: created, status: "success" })
    const user = userEvent.setup()
    renderDialog()
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries")

    const dialog = await openDialog(user)
    await fillLicense({ user, dialog })
    await user.click(dialog.getByRole("button", { name: "Add license" }))

    await waitFor(() => {
      expect(addLicense).toHaveBeenCalledWith({
        expiresAt: "2028-01-31",
        issuedAt: "2026-02-01",
        licenseNumber: "LICSW-42",
        licenseOption: "CT-LICSW",
      })
    })
    for (const queryKey of [
      LICENSES_QUERY_KEY,
      DASHBOARD_QUERY_KEY,
      COURSES_QUERY_KEY,
    ]) {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey })
    }
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    })
  })

  it("blocks an expiration date before the issue date", async () => {
    const user = userEvent.setup()
    renderDialog()

    const dialog = await openDialog(user)
    await user.click(dialog.getByRole("combobox", { name: LICENSE_PICKER }))
    await user.click(
      await screen.findByRole("option", { name: "Connecticut — LICSW" }),
    )
    await user.type(dialog.getByLabelText("License number"), "LICSW-42")
    await user.type(dialog.getByLabelText("Issue date"), "2026-02-01")
    await user.type(dialog.getByLabelText("Expiration date"), "2025-01-31")
    await user.click(dialog.getByRole("button", { name: "Add license" }))

    expect(
      await dialog.findByText("Expiration date must be after the issue date."),
    ).toBeInTheDocument()
    expect(addLicense).not.toHaveBeenCalled()
  })

  it("surfaces the server error and stays open", async () => {
    addLicense.mockResolvedValueOnce({
      code: "DUPLICATE",
      message: "You already have a Connecticut — LICSW license.",
      status: "error",
    })
    const user = userEvent.setup()
    renderDialog()

    const dialog = await openDialog(user)
    await fillLicense({ user, dialog })
    await user.click(dialog.getByRole("button", { name: "Add license" }))

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "You already have a Connecticut — LICSW license.",
    )
  })
})
