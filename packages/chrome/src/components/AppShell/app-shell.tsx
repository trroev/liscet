import type { HeaderAuth } from "@repo/chrome/types/HeaderAuth"
import Link from "next/link"
import type React from "react"
import { MobileAuth } from "../MobileAuth"
import { UserMenu } from "../UserMenu"
import { SiteFooter } from "./site-footer"
import type { MarketingNavLink } from "./site-header.client"
import { SiteHeader } from "./site-header.client"

export type AppShellProps = {
  auth: HeaderAuth
  children: React.ReactNode
  themeToggleSlot?: React.ReactNode
  navLinks?: ReadonlyArray<MarketingNavLink>
}

export const AppShell = ({
  auth,
  children,
  themeToggleSlot,
  navLinks,
}: AppShellProps) => {
  const desktopAuth =
    auth.status === "signed-in" ? (
      <UserMenu auth={auth} />
    ) : (
      <Link
        className="text-body text-text-secondary hover:text-text-primary"
        href="/sign-in"
      >
        Sign in
      </Link>
    )

  return (
    <>
      <SiteHeader
        authSlot={desktopAuth}
        mobileAuthSlot={<MobileAuth auth={auth} />}
        navLinks={navLinks}
        themeToggleSlot={themeToggleSlot}
      />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  )
}
