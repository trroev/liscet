# `@repo/chrome`

App-shell components used by `apps/web` and `apps/storybook`: the page shells
and the navigation, account menu and panels inside them. Built on top of
[`@repo/ui`](../ui/README.md) primitives.

**Layer position:** upper. May import from `@repo/ui` and `@repo/utils`. May
**not** import from any app — Biome's `noRestrictedImports` enforces this.

## Exports

Each component directory under `src/components/` is imported as
`@repo/chrome/components/<Name>`, and each type under `src/types/` as
`@repo/chrome/types/<Name>`. `HeaderAuth` is the auth state the shell renders;
the app builds it.

## Usage

```tsx
import { AppShell } from "@repo/chrome/components/AppShell"
import type { ReactNode } from "react"
import { resolveHeaderAuth } from "~/lib/header-auth"

export default async function Layout({ children }: { children: ReactNode }) {
  return <AppShell auth={await resolveHeaderAuth()}>{children}</AppShell>
}
```

## Constraints

- Chrome components assume the Tailwind tokens in `apps/web/src/styles/` are
  loaded by the consuming app.
