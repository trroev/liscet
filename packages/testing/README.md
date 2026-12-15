# `@repo/testing`

Runtime [Vitest](https://vitest.dev) test helpers — MSW handlers, fixture
factories, and a `renderWithProviders` helper that wraps components in
`SessionProvider` from [`@repo/auth`](../auth/README.md). The shared Vitest
config lives in the root `vitest.shared.ts`, not here.

**Layer position:** dev-time tooling. May import from `@repo/auth` (to wire
`SessionProvider`); not consumed by any production runtime.

## Exports

| Subpath | Owns |
|---|---|
| `@repo/testing/render` | `renderWithProviders(ui, options)`, `userEvent`, Next.js navigation factories |
| `@repo/testing/factories` | Typed fixture factories, such as `buildUser` |
| `@repo/testing/msw` | Shared MSW request handlers |
| `@repo/testing/msw/setup` | MSW server setup for Vitest |

## Usage

```tsx
import { renderWithProviders, userEvent } from "@repo/testing/render"

const { getByRole } = renderWithProviders(<SignInForm />, {
  initialUser: null,
})
```

## Constraints

- Inside this package, import only types from the `@repo/auth` root. A value
  import opens the shared `@repo/db/client` Postgres pool in every test that
  uses these helpers. `@repo/auth/session` is safe.
- `vitest` is a peer dep — install it in the consuming package.
