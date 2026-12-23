import { Autocomplete } from "@repo/ui/components/Autocomplete"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

const SUGGESTIONS = ["NASW", "PESI", "Relias"]

describe("Autocomplete", () => {
  it("suggests only the values matching what has been typed", async () => {
    render(<Autocomplete aria-label="Provider" suggestions={SUGGESTIONS} />)

    await userEvent.type(screen.getByRole("combobox"), "pe")

    expect(
      (await screen.findAllByRole("option")).map(
        (option) => option.textContent,
      ),
    ).toEqual(["PESI"])
  })

  it("picks a suggestion with the arrow keys and Enter", async () => {
    const onSuggestionSelect = vi.fn()
    render(
      <Autocomplete
        aria-label="Provider"
        onSuggestionSelect={onSuggestionSelect}
        suggestions={SUGGESTIONS}
      />,
    )
    const input = screen.getByRole("combobox")

    await userEvent.type(input, "r")
    await screen.findAllByRole("option")
    await userEvent.keyboard("{ArrowDown}{Enter}")

    expect(input).toHaveValue("Relias")
    expect(onSuggestionSelect).toHaveBeenCalledExactlyOnceWith("Relias")
  })

  it("closes the suggestions with Escape and keeps the typed text", async () => {
    render(<Autocomplete aria-label="Provider" suggestions={SUGGESTIONS} />)
    const input = screen.getByRole("combobox")

    await userEvent.type(input, "n")
    await screen.findAllByRole("option")
    await userEvent.keyboard("{Escape}")

    expect(screen.queryByRole("option")).not.toBeInTheDocument()
    expect(input).toHaveValue("n")
  })

  it("keeps the typed text when Escape is pressed with no suggestions open", async () => {
    const onValueChange = vi.fn()
    render(
      <Autocomplete
        aria-label="Provider"
        onValueChange={onValueChange}
        suggestions={SUGGESTIONS}
      />,
    )
    const input = screen.getByRole("combobox")

    await userEvent.type(input, "Unlisted")
    await userEvent.keyboard("{Escape}")

    expect(input).toHaveValue("Unlisted")
    expect(onValueChange).toHaveBeenLastCalledWith("Unlisted")
  })

  it("accepts free text that matches no suggestion", async () => {
    const onValueChange = vi.fn()
    const onSuggestionSelect = vi.fn()
    render(
      <Autocomplete
        aria-label="Provider"
        onSuggestionSelect={onSuggestionSelect}
        onValueChange={onValueChange}
        suggestions={SUGGESTIONS}
      />,
    )
    const input = screen.getByRole("combobox")

    await userEvent.type(input, "New Provider")

    expect(input).toHaveValue("New Provider")
    expect(onValueChange).toHaveBeenLastCalledWith("New Provider")
    expect(onSuggestionSelect).not.toHaveBeenCalled()
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })

  it("behaves as a plain input when there are no suggestions", async () => {
    render(<Autocomplete aria-label="Provider" suggestions={[]} />)
    const input = screen.getByRole("textbox")

    await userEvent.type(input, "NASW")

    expect(input).toHaveValue("NASW")
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })
})
