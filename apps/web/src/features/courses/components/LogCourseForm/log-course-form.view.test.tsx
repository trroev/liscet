// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest"

import type { CourseSuggestions } from "@repo/db/types/CourseSuggestions"
import { renderWithProviders, userEvent } from "@repo/testing/render"
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LogCourseResult } from "../../lib/types"
import { LogCourseFormView } from "./log-course-form.view"

afterEach(() => {
  cleanup()
})

const NO_SUGGESTIONS: CourseSuggestions = { providers: [], titles: [] }

const PAST_COURSES: CourseSuggestions = {
  providers: ["PESI", "NASW"],
  titles: [
    { provider: "PESI", title: "Ethics for Clinicians" },
    { provider: null, title: "Trauma-Informed Care" },
  ],
}

const ok = (): Promise<LogCourseResult> =>
  Promise.resolve({ status: "success", data: { courseId: "course-1" } })

const fillValidForm = async (
  user: ReturnType<typeof userEvent.setup>
): Promise<void> => {
  await user.type(screen.getByLabelText("Course title"), "Ethics 101")
  fireEvent.change(screen.getByLabelText("Completion date"), {
    target: { value: "2024-01-15" },
  })
  fireEvent.change(screen.getByLabelText("Credit hours"), {
    target: { value: "2" },
  })
  const formatTrigger = screen.getByLabelText("Format")
  formatTrigger.focus()
  await user.keyboard("{Enter}")
  await user.click(screen.getByRole("option", { name: "Live" }))
  await user.click(screen.getByRole("checkbox", { name: "Ethics" }))
  await user.click(screen.getByRole("checkbox", { name: "General" }))
}

describe("LogCourseFormView", () => {
  it("shows inline validation errors and does not submit when empty", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(ok)
    renderWithProviders(
      <LogCourseFormView
        onSubmit={onSubmit}
        onSuccess={vi.fn()}
        suggestions={NO_SUGGESTIONS}
      />
    )

    await user.click(screen.getByRole("button", { name: "Log course" }))

    expect(
      await screen.findByText("Enter the course title.")
    ).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("submits parsed values and calls onSuccess", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(ok)
    const onSuccess = vi.fn()
    renderWithProviders(
      <LogCourseFormView
        onSubmit={onSubmit}
        onSuccess={onSuccess}
        suggestions={NO_SUGGESTIONS}
      />
    )

    await fillValidForm(user)
    await user.click(screen.getByRole("button", { name: "Log course" }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        completedAt: "2024-01-15",
        format: "live",
        hours: 2,
        subjectCategories: ["general", "ethics"],
        title: "Ethics 101",
      })
    )
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
  })

  it("renders a server error when submission fails", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(
      (): Promise<LogCourseResult> =>
        Promise.resolve({ status: "error", message: "Something went wrong." })
    )
    renderWithProviders(
      <LogCourseFormView
        onSubmit={onSubmit}
        onSuccess={vi.fn()}
        suggestions={NO_SUGGESTIONS}
      />
    )

    await fillValidForm(user)
    await user.click(screen.getByRole("button", { name: "Log course" }))

    expect(await screen.findByText("Something went wrong.")).toBeInTheDocument()
  })

  it("fills an empty Provider from the past Course whose title is picked, and nothing else", async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <LogCourseFormView
        onSubmit={vi.fn(ok)}
        onSuccess={vi.fn()}
        suggestions={PAST_COURSES}
      />
    )

    await user.type(screen.getByLabelText("Course title"), "ethics")
    await user.click(
      await screen.findByRole("option", { name: "Ethics for Clinicians" })
    )

    expect(screen.getByLabelText("Course title")).toHaveValue(
      "Ethics for Clinicians"
    )
    expect(screen.getByLabelText("Provider (optional)")).toHaveValue("PESI")
    expect(screen.getByLabelText("Completion date")).toHaveValue("")
    expect(screen.getByLabelText("Credit hours")).toHaveValue(null)
  })

  it("leaves a Provider the Practitioner typed when a past title is picked", async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <LogCourseFormView
        onSubmit={vi.fn(ok)}
        onSuccess={vi.fn()}
        suggestions={PAST_COURSES}
      />
    )

    await user.type(screen.getByLabelText("Provider (optional)"), "Relias")
    await user.keyboard("{Escape}")
    await user.type(screen.getByLabelText("Course title"), "ethics")
    await user.click(
      await screen.findByRole("option", { name: "Ethics for Clinicians" })
    )

    expect(screen.getByLabelText("Provider (optional)")).toHaveValue("Relias")
  })
})
