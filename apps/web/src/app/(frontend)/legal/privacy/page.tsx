import type { Metadata } from "next"
import type React from "react"

import Privacy from "~/features/legal/content/privacy.mdx"
import { MarketingPage } from "~/features/marketing/components/MarketingPage"

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "What Liscet collects, who helps run it, and how to export or delete your data.",
}

export default function PrivacyPage(): React.JSX.Element {
  return (
    <MarketingPage>
      <Privacy />
    </MarketingPage>
  )
}
