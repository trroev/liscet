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
import { RemoveLicenseDialog } from "./remove-license-dialog"

// @vitest-environment jsdom

const { removeLicense } = vi.hoisted(() => ({ removeLicense: vi.fn() }))

vi.mock("../../actions/remove-license", () => ({ removeLicense }))

const license: LicenseView = {
  expiresAt: "2028-01-31T00:00:00.000Z",
  id: "license-2",
  issuedAt: "2026-02-01T00:00:00.000Z",
  licenseNumber: "LICSW-42",
  licenseType: "LICSW",
  state: "CT",
  status: "active",
}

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
  render(<RemoveLicenseDialog license={license} />, { wrapper })
}

const openDialog = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("button", { name: "Remove" }))
  return within(await screen.findByRole("dialog"))
}

beforeEach(() => {
  removeLicense.mockReset()
})

afterEach(() => {
  cleanup()
})

describe("RemoveLicenseDialog", () => {
  it("removes the License after confirming, refreshes the views, and closes", async () => {
    removeLicense.mockResolvedValueOnce({ data: undefined, status: "success" })
    const user = userEvent.setup()
    renderDialog()
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries")

    const dialog = await openDialog(user)
    await user.click(dialog.getByRole("button", { name: "Remove license" }))

    await waitFor(() => {
      expect(removeLicense).toHaveBeenCalledWith({ licenseId: "license-2" })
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

  it("does nothing when cancelled", async () => {
    const user = userEvent.setup()
    renderDialog()

    const dialog = await openDialog(user)
    await user.click(dialog.getByRole("button", { name: "Cancel" }))

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    })
    expect(removeLicense).not.toHaveBeenCalled()
  })

  it("surfaces the server error and stays open", async () => {
    removeLicense.mockResolvedValueOnce({
      code: "NOT_FOUND",
      message: "License not found.",
      status: "error",
    })
    const user = userEvent.setup()
    renderDialog()

    const dialog = await openDialog(user)
    await user.click(dialog.getByRole("button", { name: "Remove license" }))

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "License not found.",
    )
  })
})
