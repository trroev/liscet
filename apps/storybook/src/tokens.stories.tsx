import { preview } from "@repo/ui/storybook/preview"

import { Tokens as Component, SpacingProbe } from "./tokens"

const meta = preview.meta({
  component: Component,
  parameters: { layout: "fullscreen" },
  title: "Foundations/Tokens",
})

export const Reference = meta.story({})

export const Spacing = meta.story({
  render: () => <SpacingProbe />,
})
