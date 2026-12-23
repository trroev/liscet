// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest"

import type { CourseSuggestions } from "@repo/db/types/CourseSuggestions"
import type { EditCourseInput, LogCourseResult } from "../../lib/types"

import { renderWithProviders, userEvent } from "@repo/testing/render"
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { CourseFormView } from "./course-form.view"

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
  user: ReturnType<typeof userEvent.setup>,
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

describe("CourseFormView", () => {
  it("shows inline validation errors and does not submit when empty", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(ok)
    renderWithProviders(
      <CourseFormView
        onSubmit={onSubmit}
        onSuccess={vi.fn()}
        submitLabel="Log course"
        suggestions={NO_SUGGESTIONS}
      />,
    )

    await user.click(screen.getByRole("button", { name: "Log course" }))

    expect(
      await screen.findByText("Enter the course title."),
    ).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("submits parsed values and calls onSuccess", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(ok)
    const onSuccess = vi.fn()
    renderWithProviders(
      <CourseFormView
        onSubmit={onSubmit}
        onSuccess={onSuccess}
        submitLabel="Log course"
        suggestions={NO_SUGGESTIONS}
      />,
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
      }),
    )
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
  })

  it("renders a server error when submission fails", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(
      (): Promise<LogCourseResult> =>
        Promise.resolve({ status: "error", message: "Something went wrong." }),
    )
    renderWithProviders(
      <CourseFormView
        onSubmit={onSubmit}
        onSuccess={vi.fn()}
        submitLabel="Log course"
        suggestions={NO_SUGGESTIONS}
      />,
    )

    await fillValidForm(user)
    await user.click(screen.getByRole("button", { name: "Log course" }))

    expect(await screen.findByText("Something went wrong.")).toBeInTheDocument()
  })

  it("fills an empty Provider from the past Course whose title is picked, and nothing else", async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <CourseFormView
        onSubmit={vi.fn(ok)}
        onSuccess={vi.fn()}
        submitLabel="Log course"
        suggestions={PAST_COURSES}
      />,
    )

    await user.type(screen.getByLabelText("Course title"), "ethics")
    await user.click(
      await screen.findByRole("option", { name: "Ethics for Clinicians" }),
    )

    expect(screen.getByLabelText("Course title")).toHaveValue(
      "Ethics for Clinicians",
    )
    expect(screen.getByLabelText("Provider (optional)")).toHaveValue("PESI")
    expect(screen.getByLabelText("Completion date")).toHaveValue("")
    expect(screen.getByLabelText("Credit hours")).toHaveValue(null)
  })

  it("leaves a Provider the Practitioner typed when a past title is picked", async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <CourseFormView
        onSubmit={vi.fn(ok)}
        onSuccess={vi.fn()}
        submitLabel="Log course"
        suggestions={PAST_COURSES}
      />,
    )

    await user.type(screen.getByLabelText("Provider (optional)"), "Relias")
    await user.keyboard("{Escape}")
    await user.type(screen.getByLabelText("Course title"), "ethics")
    await user.click(
      await screen.findByRole("option", { name: "Ethics for Clinicians" }),
    )

    expect(screen.getByLabelText("Provider (optional)")).toHaveValue("Relias")
  })

  describe("editing a Course", () => {
    const INITIAL_VALUES = {
      approvingBody: "APA",
      completedAt: "2024-01-15",
      format: "live",
      hours: "2",
      provider: "PESI",
      subjectCategories: ["ethics"],
      title: "Ethics 101",
    } as const

    const renderEdit = (
      onSubmit: (input: EditCourseInput) => Promise<LogCourseResult>,
    ): void => {
      renderWithProviders(
        <CourseFormView
          hasCertificate
          initialValues={{
            ...INITIAL_VALUES,
            subjectCategories: [...INITIAL_VALUES.subjectCategories],
          }}
          onSubmit={onSubmit}
          onSuccess={vi.fn()}
          submitLabel="Save changes"
          suggestions={NO_SUGGESTIONS}
        />,
      )
    }

    it("submits the saved values and keeps the certificate when nothing changes", async () => {
      const user = userEvent.setup()
      const onSubmit = vi.fn(ok)
      renderEdit(onSubmit)

      await user.click(screen.getByRole("button", { name: "Save changes" }))

      await waitFor(() =>
        expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
          approvingBody: "APA",
          certificate: null,
          completedAt: "2024-01-15",
          format: "live",
          hours: 2,
          provider: "PESI",
          removeCertificate: false,
          subjectCategories: ["ethics"],
          title: "Ethics 101",
        }),
      )
    })

    it("clears the Approving Body", async () => {
      const user = userEvent.setup()
      const onSubmit = vi.fn(ok)
      renderEdit(onSubmit)

      screen.getByLabelText("Approving body (optional)").focus()
      await user.keyboard("{Enter}")
      await user.click(screen.getByRole("option", { name: "None or not sure" }))
      await user.click(screen.getByRole("button", { name: "Save changes" }))

      await waitFor(() =>
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({ approvingBody: null }),
        ),
      )
    })

    it("asks to remove the attached certificate when ticked", async () => {
      const user = userEvent.setup()
      const onSubmit = vi.fn(ok)
      renderEdit(onSubmit)

      await user.click(
        screen.getByRole("checkbox", { name: "Remove certificate" }),
      )
      await user.click(screen.getByRole("button", { name: "Save changes" }))

      await waitFor(() =>
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({ removeCertificate: true }),
        ),
      )
    })
  })
})
