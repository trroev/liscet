# `@repo/auth`

[better-auth](https://www.better-auth.com) configuration for Liscet. Wraps
the server-side `betterAuth(...)` factory, exposes a typed React client with a
friendlier `{ status, ... }` result shape, and ships a thin `SessionProvider` /
`useSession` pair seeded by the server.

**Layer position:** mid. Imports from foundation packages (`@repo/env`) and
`@repo/db`, which owns the auth schema, its migrations and the shared client.
Consumed by `apps/web` and `@repo/testing` (for `renderWithProviders`).

## Exports

| Subpath | Owns |
|---|---|
| `@repo/auth` | `createAuth({ options?, additionalSignupEmails? })`, the shared `auth` singleton, `Session` / `User` types |
| `@repo/auth/client` | `authClient` (`signIn.email`, `signIn.social`, `signUp.email`), `AuthResult<T>` |
| `@repo/auth/errors` | `friendlyAuthMessage`, `friendlyOAuthErrorMessage`, `GENERIC_AUTH_ERROR_MESSAGE` |
| `@repo/auth/session` | `<SessionProvider>` (client), `useSession()` |
| `@repo/auth/social-providers` | `SOCIAL_PROVIDERS`, `SocialProvider` — the OAuth providers offered on the auth forms |

## Usage

```ts
// Server: validate a session in a Server Component / route handler
import { auth } from "@repo/auth"

const session = await auth.api.getSession({ headers })
```

```ts
// Client: typed wrapper that returns { status, ... } instead of throwing
import { authClient } from "@repo/auth/client"

const result = await authClient.signIn.email({ email, password })
if (result.status === "error") setFormError(result.friendlyMessage)
```

```tsx
// Hydrate session context from the server on every request
import { SessionProvider } from "@repo/auth/session"

<SessionProvider initialUser={user}>{children}</SessionProvider>
```

## Constraints

- `DATABASE_URL` is validated by [`@repo/env/database`](../env/README.md) and
  `BETTER_AUTH_SECRET` / `BETTER_AUTH_URL` / `GOOGLE_CLIENT_ID` /
  `GOOGLE_CLIENT_SECRET` / `SIGNUP_ALLOWLIST` by
  [`@repo/env/auth`](../env/README.md).
  Importing this package eagerly opens the shared `@repo/db/client` Postgres
  pool — Node-only.
- Sign-up is closed to the comma-separated `SIGNUP_ALLOWLIST` (ADR 0004).
  `createAuth` always installs the `signupAllowlist` plugin, whose
  `user.create.before` hook rejects any other email, case-insensitively, with
  `SIGNUP_NOT_ALLOWED`. It covers email/password sign-up and a first Google
  sign-in, which comes back as `?error=signup_not_allowed`. Existing users
  are never re-checked. A missing or blank list closes sign-up to everyone.
  `additionalSignupEmails` widens the list for one instance; only the seed
  script uses it, for its fixture Practitioners.
- Google is the only social provider. `account.accountLinking` is enabled
  **without** `trustedProviders`: better-auth links an OAuth account to an
  existing email/password user only when the provider reports a **verified**
  email, so a Google sign-in with a matching verified email joins the existing
  user instead of creating a duplicate. Do not add `trustedProviders` — a
  trusted provider links even on an unverified email.
- Google is configured with `prompt: "select_account"` so users with several
  Google accounts always choose one. Most failures after the redirect to Google
  (a cancelled consent, an unlinkable account, a missing email) come back to the
  page that started the flow as `?error=<code>`; map codes to copy with
  `friendlyOAuthErrorMessage`. Failures before better-auth can read its state
  (`state_mismatch`, `please_restart_the_process`) land on better-auth's default
  `/api/auth/error` page instead, so those entries in the map are defensive.
- Server actions invoked from the client rely on Next.js 16's same-origin /
  `Origin`-header CSRF check; no custom CSRF token layer.
