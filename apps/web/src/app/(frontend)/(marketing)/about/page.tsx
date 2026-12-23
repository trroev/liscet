import type { Metadata } from "next"
import type React from "react"

import { MarketingPage } from "~/features/marketing/components/MarketingPage"
import About from "~/features/marketing/content/about.mdx"

export const metadata: Metadata = {
  title: "About",
  description:
    "Liscet keeps your licenses, renewal dates and CE Hours in one place, so you always know where you stand.",
}

export default function AboutPage(): React.JSX.Element {
  return (
    <MarketingPage>
      <About />
    </MarketingPage>
  )
}
