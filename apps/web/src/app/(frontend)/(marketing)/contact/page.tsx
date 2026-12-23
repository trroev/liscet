import type { Metadata } from "next"
import type React from "react"

import { MarketingPage } from "~/features/marketing/components/MarketingPage"
import Contact from "~/features/marketing/content/contact.mdx"

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Liscet at support@liscet.com.",
}

export default function ContactPage(): React.JSX.Element {
  return (
    <MarketingPage>
      <Contact />
    </MarketingPage>
  )
}
