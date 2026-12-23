import type { Metadata } from "next"
import type React from "react"

import { MarketingPage } from "~/features/marketing/components/MarketingPage"
import { SignInLink } from "~/features/marketing/components/SignInLink"
import Landing from "~/features/marketing/content/landing.mdx"

export const metadata: Metadata = {
  title: "CE Hour and License Renewal Tracker",
  description:
    "Liscet tracks your licenses, renewal cycles and CE Hours, and reminds you before each renewal deadline.",
}

export default function HomePage(): React.JSX.Element {
  return (
    <MarketingPage>
      <Landing components={{ SignInLink }} />
    </MarketingPage>
  )
}
