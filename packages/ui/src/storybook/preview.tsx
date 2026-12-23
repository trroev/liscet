import type { Decorator } from "@storybook/nextjs-vite"

import { withThemeByDataAttribute } from "@storybook/addon-themes"
import { definePreview } from "@storybook/nextjs-vite"

const withFontSans: Decorator = (Story) => (
  <div className="font-sans">
    <Story />
  </div>
)

export const preview = definePreview({
  addons: [],
  parameters: {
    layout: "centered",
    controls: {
      matchers: {
        color: /(?:background|color)$/iu,
        date: /Date$/iu,
      },
    },
    a11y: { test: "todo" },
  },
  decorators: [
    withThemeByDataAttribute({
      themes: { light: "light", dark: "dark" },
      defaultTheme: "light",
      attributeName: "data-theme",
    }),
    withFontSans,
  ],
})
