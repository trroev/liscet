# `@repo/ui`

Shared React component primitives — thin wrappers over [Base UI](https://base-ui.com),
styled with Tailwind v4 and `tailwind-variants`. Used by `@repo/chrome`,
`apps/web`, and `apps/storybook`.

**Layer position:** middle-foundation. May depend on `@repo/utils` only, and
may **not** import from any app; see
[Import boundaries](../../README.md#import-boundaries).

## Exports

Each component directory under `src/components/` is imported as
`@repo/ui/components/<Name>`.

Plus shared helpers:

| Subpath | Owns |
|---|---|
| `@repo/ui/utils/cn` | `cn(...)` — `clsx` + `twMerge` with the repo's tailwind-merge config |
| `@repo/ui/utils/tv` | `tv(...)` — `tailwind-variants` pre-configured |
| `@repo/ui/utils/twMergeConfig` | Shared `tailwind-merge` config |
| `@repo/ui/test/axe`, `@repo/ui/test/setup` | Vitest test helpers for component packages |
| `@repo/ui/storybook/preview` | `preview` — the CSF-factories Storybook preview every story calls `preview.meta()` on (dev-time only) |

## Usage

```tsx
import { Button } from "@repo/ui/components/Button"
import { cn } from "@repo/ui/utils/cn"

<Button variant="primary" className={cn("w-full", className)}>
  Sign in
</Button>
```

## Conventions

- One component per PascalCase directory; files inside are kebab-case
  (`button.tsx`, `button.variants.ts`, `index.ts`). Variant configs live in
  `<name>.variants.ts` only when the component takes variants.
- Cross-directory imports use the package alias (`@repo/ui/utils/cn`); siblings
  inside the same directory use relative `./` imports.
