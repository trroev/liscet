import "@testing-library/jest-dom/vitest"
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
import type { CourseView } from "../../lib/types"
import { CoursesView } from "./courses-view"

// @vitest-environment jsdom

const { deleteCourse, getCourses } = vi.hoisted(() => ({
  deleteCourse: vi.fn(),
  getCourses: vi.fn(),
}))

vi.mock("../../actions/delete-course", () => ({ deleteCourse }))

vi.mock("../../actions/get-courses", () => ({ getCourses }))

vi.mock("../../actions/get-certificate-url", () => ({
  getCertificateUrl: vi.fn(),
}))

const course = (overrides: Partial<CourseView>): CourseView => ({
  completedAt: "2027-03-01T00:00:00.000Z",
  credits: [],
  format: "live",
  hasCertificate: false,
  hours: 3,
  id: "course-1",
  provider: null,
  subjectCategories: [],
  title: "Ethics 101",
  ...overrides,
})

const ethics = course({ id: "course-1", title: "Ethics 101" })
const trauma = course({ id: "course-2", title: "Trauma-Informed Care" })

const renderView = (courses: Array<CourseView>): void => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <CoursesView initialData={{ courses }} userSlug="jane" />
    </QueryClientProvider>
  )
}

const confirmRemove = async (title: string): Promise<void> => {
  const user = userEvent.setup()
  const row = screen.getByRole("region", { name: title })
  await user.click(within(row).getByRole("button", { name: "Remove" }))
  const dialog = within(await screen.findByRole("dialog"))
  await user.click(dialog.getByRole("button", { name: "Remove course" }))
}

describe("CoursesView", () => {
  beforeEach(() => {
    deleteCourse.mockReset()
    getCourses.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("does not remove until the Practitioner confirms", async () => {
    const user = userEvent.setup()
    renderView([ethics])

    await user.click(screen.getByRole("button", { name: "Remove" }))
    const dialog = within(await screen.findByRole("dialog"))
    await user.click(dialog.getByRole("button", { name: "Cancel" }))

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    })
    expect(deleteCourse).not.toHaveBeenCalled()
    expect(screen.getByText("Ethics 101")).toBeInTheDocument()
  })

  it("removes the confirmed Course and drops it from the list", async () => {
    deleteCourse.mockResolvedValueOnce({ data: undefined, status: "success" })
    getCourses.mockResolvedValueOnce({ courses: [trauma] })
    renderView([ethics, trauma])

    await confirmRemove("Ethics 101")

    expect(deleteCourse).toHaveBeenCalledWith("course-1")
    await waitFor(() => {
      expect(screen.queryByText("Ethics 101")).not.toBeInTheDocument()
    })
    expect(screen.getByText("Trauma-Informed Care")).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("shows the action's error and keeps the Course listed when the removal fails", async () => {
    deleteCourse.mockResolvedValueOnce({
      message: "Course not found.",
      status: "error",
    })
    renderView([ethics])

    await confirmRemove("Ethics 101")

    const dialog = within(screen.getByRole("dialog"))
    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Course not found."
    )
    expect(
      screen.getByRole("region", { hidden: true, name: "Ethics 101" })
    ).toBeInTheDocument()
  })
})
