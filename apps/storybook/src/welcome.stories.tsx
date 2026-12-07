import { preview } from "@repo/ui/storybook/preview"

import { Welcome as Component } from "./welcome"

const meta = preview.meta({
  component: Component,
  parameters: { layout: "fullscreen" },
  title: "Foundations/Welcome",
})

export const Overview = meta.story({})
