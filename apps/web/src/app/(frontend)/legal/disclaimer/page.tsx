import type { Metadata } from "next"
import type React from "react"

import Disclaimer from "~/features/legal/content/disclaimer.mdx"
import { MarketingPage } from "~/features/marketing/components/MarketingPage"

export const metadata: Metadata = {
  title: "Disclaimer",
  description:
    "Liscet helps you track your CE Hours. You remain responsible for verifying compliance with your state board.",
}

export default function DisclaimerPage(): React.JSX.Element {
  return (
    <MarketingPage>
      <Disclaimer />
    </MarketingPage>
  )
}
