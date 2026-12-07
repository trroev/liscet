import type React from "react"

export type MarketingPageProps = {
  children: React.ReactNode
}

export const MarketingPage = ({
  children,
}: MarketingPageProps): React.JSX.Element => (
  <section className="constrainer py-16 lg:py-24">
    <div className="max-w-3xl space-y-6">{children}</div>
  </section>
)
