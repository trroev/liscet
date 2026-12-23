import type React from "react"

import Link from "next/link"

import { button } from "@repo/ui/components/Button"

export type SignInLinkProps = {
  children: React.ReactNode
}

export const SignInLink = ({
  children,
}: SignInLinkProps): React.JSX.Element => (
  <Link className={button()} href="/sign-in">
    {children}
  </Link>
)
