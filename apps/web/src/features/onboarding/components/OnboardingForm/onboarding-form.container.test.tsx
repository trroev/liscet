// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest"

import { renderWithProviders, userEvent } from "@repo/testing/render"
import { screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"

import { OnboardingForm } from "./onboarding-form"

const { completeOnboarding, refresh } = vi.hoisted(() => ({
  completeOnboarding: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh }),
}))
vi.mock("../../actions/check-slug-availability", () => ({
  checkSlugAvailability: async () => ({
    data: { available: true },
    status: "success",
  }),
}))
vi.mock("../../actions/complete-onboarding", () => ({ completeOnboarding }))

it("refreshes the route when no answer comes back, so a saved account moves on", async () => {
  completeOnboarding.mockRejectedValueOnce(new TypeError("Failed to fetch"))
  const user = userEvent.setup()
  renderWithProviders(<OnboardingForm initialSlug="trevor-mathiak" />)

  expect(await screen.findByText("Available.")).toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Continue" }))
  await user.click(screen.getByLabelText("State and license type"))
  await user.keyboard("{ArrowDown}{Enter}")
  await user.click(screen.getByRole("button", { name: "Continue" }))
  await user.type(screen.getByLabelText("License number"), "L-1")
  await user.type(screen.getByLabelText("Issue date"), "2025-01-01")
  await user.type(screen.getByLabelText("Expiration date"), "2027-01-01")
  await user.click(screen.getByRole("button", { name: "Finish" }))

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Check before trying again."
  )
  expect(refresh).toHaveBeenCalledOnce()
})
