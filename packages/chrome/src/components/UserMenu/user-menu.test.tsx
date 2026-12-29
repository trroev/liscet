// @vitest-environment jsdom

import type { SignedInAuth } from "@repo/chrome/types/HeaderAuth"
import type { ReactNode } from "react"

import { Component } from "react"

import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it } from "vitest"

import { AppFrameUserMenu } from "../AppFrame/app-frame-user-menu"
import { UserMenu } from "./user-menu"

class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  override state: { hasError: boolean } = { hasError: false }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true }
  }

  override render(): ReactNode {
    return this.state.hasError ? <p>Something broke</p> : this.props.children
  }
}

const auth: SignedInAuth = {
  avatarUrl: null,
  displayName: "Pat",
  initials: "P",
  onSignOut: () => Promise.reject(new TypeError("Failed to fetch")),
  status: "signed-in",
}

afterEach(cleanup)

describe("signing out from an account menu", () => {
  it.each([
    { menu: <UserMenu auth={auth} />, name: "site header" },
    {
      menu: <AppFrameUserMenu auth={auth} profileHref="/pat" />,
      name: "app frame",
    },
  ])("shows the error page when the $name request fails", async ({ menu }) => {
    const user = userEvent.setup()
    render(<ErrorBoundary>{menu}</ErrorBoundary>)

    await user.click(screen.getByRole("button", { name: /Account menu/ }))
    await user.click(await screen.findByRole("menuitem", { name: "Sign out" }))

    expect(await screen.findByText("Something broke")).toBeTruthy()
  })
})
