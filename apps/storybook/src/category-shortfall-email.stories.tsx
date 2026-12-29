import type { CategoryShortfall } from "@repo/emails/templates/CategoryShortfall"
import type { ReactElement } from "react"

import { CategoryShortfallEmail } from "@repo/emails/templates/CategoryShortfall"
import { preview } from "@repo/ui/storybook/preview"

import { EmailFrame } from "./email-frame"

type CategoryShortfallPreviewProps = {
  readonly practitionerName: string
  readonly licenseType: string
  readonly state: string
  readonly renewalDate: string
  readonly shortfalls: CategoryShortfall[]
}

const CategoryShortfallPreview = ({
  practitionerName,
  licenseType,
  state,
  renewalDate,
  shortfalls,
}: CategoryShortfallPreviewProps): ReactElement => (
  <EmailFrame
    email={
      <CategoryShortfallEmail
        licenseType={licenseType}
        practitionerName={practitionerName}
        renewalDate={renewalDate}
        shortfalls={shortfalls}
        state={state}
      />
    }
  />
)

const meta = preview.meta({
  args: {
    licenseType: "LCSW",
    practitionerName: "Jordan Rivera",
    renewalDate: "2026-07-15T12:00:00Z",
    shortfalls: [
      { category: "law-and-ethics", credited: 2, required: 6 },
      { category: "suicide-risk", credited: 0, required: 1 },
    ],
    state: "CA",
  },
  component: CategoryShortfallPreview,
  parameters: { layout: "fullscreen" },
  title: "Emails/CategoryShortfall",
})

export const Default = meta.story({})

export const SingleCategory = meta.story({
  args: {
    shortfalls: [{ category: "cultural-competency", credited: 4, required: 6 }],
  },
})
