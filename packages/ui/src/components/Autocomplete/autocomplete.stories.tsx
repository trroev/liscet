import { Field } from "@repo/ui/components/Field"
import { preview } from "@repo/ui/storybook/preview"
import { action } from "storybook/actions"

import { Autocomplete as Component } from "./autocomplete"

const PROVIDERS = ["NASW", "PESI", "Relias", "CE4Less"]

const meta = preview.meta({
  args: {
    "aria-label": "Provider",
    onSuggestionSelect: action("onSuggestionSelect"),
    onValueChange: action("onValueChange"),
    placeholder: "Start typing a provider…",
    suggestions: PROVIDERS,
  },
  argTypes: {
    suggestions: { table: { disable: true } },
  },
  component: Component,
  parameters: { layout: "centered" },
  title: "Molecules/Autocomplete",
})

export const Default = meta.story({})

export const Showcase = meta.story({
  render: () => (
    <div className="flex w-80 flex-col gap-5">
      <Field label="Provider">
        <Component suggestions={PROVIDERS} />
      </Field>
      <Field
        hint="No past values, so it behaves as a plain input."
        label="Title"
      >
        <Component suggestions={[]} />
      </Field>
      <Field error="Enter a provider." label="With error">
        <Component suggestions={PROVIDERS} />
      </Field>
      <Field label="Disabled">
        <Component defaultValue="NASW" disabled suggestions={PROVIDERS} />
      </Field>
    </div>
  ),
})
