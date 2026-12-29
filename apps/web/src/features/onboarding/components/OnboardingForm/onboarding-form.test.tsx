// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest"

import type { CheckSlugAvailabilityResult } from "../../lib/types"

import { renderWithProviders, userEvent } from "@repo/testing/render"
import { act, cleanup, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { OnboardingFormView } from "./onboarding-form.view"

afterEach(() => {
  cleanup()
})

const availableSlug = (): Promise<CheckSlugAvailabilityResult> =>
  Promise.resolve({ data: { available: true }, status: "success" })

describe("OnboardingFormView", () => {
  it("normalizes the typed slug and previews the URL", async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <OnboardingFormView
        onCheckSlug={availableSlug}
        onNavigate={vi.fn()}
        onSubmit={vi.fn()}
      />
    )
    const input = screen.getByLabelText("Account URL")
    await user.type(input, "Trevor Mathiak")
    expect(input).toHaveValue("trevor-mathiak")
    expect(screen.getByText("liscet.com/trevor-mathiak")).toBeInTheDocument()
  })

  it("pre-fills the slug from initialSlug and confirms availability", async () => {
    renderWithProviders(
      <OnboardingFormView
        initialSlug="trevor-mathiak"
        onCheckSlug={availableSlug}
        onNavigate={vi.fn()}
        onSubmit={vi.fn()}
      />
    )
    expect(screen.getByLabelText("Account URL")).toHaveValue("trevor-mathiak")
    await waitFor(() =>
      expect(screen.getByText("Available.")).toBeInTheDocument()
    )
  })

  it("gates Continue on slug availability and advances to the license step", async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <OnboardingFormView
        onCheckSlug={availableSlug}
        onNavigate={vi.fn()}
        onSubmit={vi.fn()}
      />
    )
    await user.type(screen.getByLabelText("Account URL"), "trevor-mathiak")
    const continueButton = screen.getByRole("button", { name: "Continue" })
    expect(continueButton).toBeDisabled()

    await waitFor(() =>
      expect(screen.getByText("Available.")).toBeInTheDocument()
    )
    expect(continueButton).toBeEnabled()

    await user.click(continueButton)
    expect(screen.getByLabelText("State and license type")).toBeInTheDocument()
  })

  it.each<{
    name: string
    failure: () => Promise<CheckSlugAvailabilityResult>
  }>([
    {
      failure: () => Promise.reject(new TypeError("Failed to fetch")),
      name: "never reaches the server",
    },
    {
      failure: () =>
        Promise.resolve({
          message: "Something went wrong. Please try again.",
          status: "error",
        }),
      name: "returns an error",
    },
  ])("offers another check when the slug check $name", async ({ failure }) => {
    const user = userEvent.setup()
    const onCheckSlug = vi
      .fn<(slug: string) => Promise<CheckSlugAvailabilityResult>>()
      .mockImplementationOnce(failure)
      .mockImplementation(availableSlug)
    renderWithProviders(
      <OnboardingFormView
        initialSlug="trevor-mathiak"
        onCheckSlug={onCheckSlug}
        onNavigate={vi.fn()}
        onSubmit={vi.fn()}
      />
    )

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Something went wrong. Please try again."
    )
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled()

    await user.click(screen.getByRole("button", { name: "Check again" }))

    expect(await screen.findByText("Available.")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled()
  })

  it("ignores a slow answer about a slug that has since changed", async () => {
    const user = userEvent.setup()
    let answerFirst: (result: CheckSlugAvailabilityResult) => void = vi.fn()
    const firstAnswer = new Promise<CheckSlugAvailabilityResult>((resolve) => {
      answerFirst = resolve
    })
    const onCheckSlug = vi
      .fn<(slug: string) => Promise<CheckSlugAvailabilityResult>>()
      .mockReturnValueOnce(firstAnswer)
      .mockReturnValue(new Promise(() => undefined))
    renderWithProviders(
      <OnboardingFormView
        initialSlug="first"
        onCheckSlug={onCheckSlug}
        onNavigate={vi.fn()}
        onSubmit={vi.fn()}
      />
    )
    await waitFor(() => expect(onCheckSlug).toHaveBeenCalledWith("first"))

    await user.type(screen.getByLabelText("Account URL"), "-second")
    await act(async () => {
      answerFirst({ data: { available: true }, status: "success" })
      await firstAnswer
    })

    expect(screen.queryByText("Available.")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled()
  })

  it("keeps the current slug's answer when an older one arrives after it", async () => {
    const user = userEvent.setup()
    let answerFirst: (result: CheckSlugAvailabilityResult) => void = vi.fn()
    const firstAnswer = new Promise<CheckSlugAvailabilityResult>((resolve) => {
      answerFirst = resolve
    })
    const onCheckSlug = vi
      .fn<(slug: string) => Promise<CheckSlugAvailabilityResult>>()
      .mockReturnValueOnce(firstAnswer)
      .mockImplementation(availableSlug)
    renderWithProviders(
      <OnboardingFormView
        initialSlug="first"
        onCheckSlug={onCheckSlug}
        onNavigate={vi.fn()}
        onSubmit={vi.fn()}
      />
    )
    await waitFor(() => expect(onCheckSlug).toHaveBeenCalledWith("first"))
    await user.type(screen.getByLabelText("Account URL"), "-second")
    expect(await screen.findByText("Available.")).toBeInTheDocument()

    await act(async () => {
      answerFirst({
        data: { available: false, reason: "taken" },
        status: "success",
      })
      await firstAnswer
    })

    expect(screen.getByText("Available.")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled()
  })

  it("returns to the URL step with a suggestion when the slug is taken on submit", async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <OnboardingFormView
        initialSlug="trevor-mathiak"
        onCheckSlug={availableSlug}
        onNavigate={vi.fn()}
        onSubmit={() =>
          Promise.resolve({
            code: "SLUG_TAKEN",
            message: "That slug is taken.",
            status: "error",
            suggestion: "trevor-mathiak-2",
          })
        }
      />
    )
    expect(await screen.findByText("Available.")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Continue" }))
    await user.click(screen.getByLabelText("State and license type"))
    await user.keyboard("{ArrowDown}{Enter}")
    await user.click(screen.getByRole("button", { name: "Continue" }))
    await user.type(screen.getByLabelText("License number"), "L-1")
    await user.type(screen.getByLabelText("Issue date"), "2025-01-01")
    await user.type(screen.getByLabelText("Expiration date"), "2027-01-01")
    await user.click(screen.getByRole("button", { name: "Finish" }))

    expect(await screen.findByText("trevor-mathiak-2")).toBeInTheDocument()
    expect(screen.getByRole("alert")).toHaveTextContent("That slug is taken.")
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled()
  })

  it("can navigate back from the license step to the URL step", async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <OnboardingFormView
        initialSlug="trevor-mathiak"
        onCheckSlug={availableSlug}
        onNavigate={vi.fn()}
        onSubmit={vi.fn()}
      />
    )
    await waitFor(() =>
      expect(screen.getByText("Available.")).toBeInTheDocument()
    )
    await user.click(screen.getByRole("button", { name: "Continue" }))
    expect(screen.getByLabelText("State and license type")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Back" }))
    expect(screen.getByLabelText("Account URL")).toBeInTheDocument()
  })
})
