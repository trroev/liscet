import { button } from "@repo/ui/components/Button"
import Link from "next/link"
import type React from "react"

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
