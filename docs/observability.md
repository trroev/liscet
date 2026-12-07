# Observability

The app is instrumented with two tools: **Sentry** for error tracking and error-only session replay, and **Axiom** for structured logs via the Vercel log drain. There is no product analytics and no in-app feedback widget (ADR 0004).

## Sentry

- Wired via `@sentry/nextjs` through `apps/web/next.config.ts` (`withSentryConfig`) plus the Next.js instrumentation hooks:
  - `apps/web/src/instrumentation.ts` — `register()` loads `sentry.server.config.ts` / `sentry.edge.config.ts` per `NEXT_RUNTIME`; exports `onRequestError` for server-render errors.
  - `apps/web/src/instrumentation-client.ts` — browser `init()` plus `onRouterTransitionStart` for client-boundary capture.
  - `apps/web/src/app/global-error.tsx` — `captureException` for the client error boundary.
- Source maps upload only in CI: `next.config.ts` sets `silent: !process.env.CI`, and the upload requires `SENTRY_AUTH_TOKEN` / `SENTRY_ORG` / `SENTRY_PROJECT`, which are present in CI and absent in dev.
- **Events are tunnelled through the app.** `next.config.ts` sets `tunnelRoute: true`, so the browser SDK posts errors and replays to a same-origin route that Sentry generates at random on each build and proxies on to Sentry ingest. Content blockers block `*.ingest.sentry.io` directly, which would otherwise drop every event from a Practitioner running one.
- **Session Replay is error-only.** `apps/web/src/instrumentation-client.ts` registers `replayIntegration()` with `replaysSessionSampleRate: 0` and `replaysOnErrorSampleRate: 1`: no session is recorded up front, but when an error is captured Sentry uploads the buffered replay of what led up to it. Masking is privacy-first (`maskAllText`, `maskAllInputs`, `blockAllMedia`), so rendered text and input values (certificate filenames included) are masked. Page and request URLs are still recorded, so keep identifiers and filenames out of URLs. Replay runs for every visitor, signed in or not.
- `~/components/SentryUser` calls `setUser({ id })` from the better-auth session. **Follow-up:** once the `users` collection mirror is live, switch this to `setUser({ id: practitionerId })` and add `setContext('license', { state, licenseType })` in every server action and Payload hook.

### Environment

`packages/env/src/app.ts` validates `NEXT_PUBLIC_SENTRY_DSN` (client), `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` (server).

## Axiom

No SDK is required. Logs reach Axiom through a **Vercel log drain** configured in the Vercel project settings (Project → Settings → Log Drains → Axiom), not in code. Application logs are JSON from `@repo/logger` (pino), so structured fields — `name`, `level` (pino numeric: `error` = 50, `fatal` = 60), `msg`, `err` — are queryable once Vercel forwards them.

> Field paths below assume Vercel's Axiom integration parses the JSON log line into top-level fields. If your integration nests the parsed payload (e.g. under `message`), prefix the field references accordingly.

### Saved query: cron job failures

Surfaces error/fatal logs emitted by cron sub-loggers (created with `createLogger({ name: "cron.<job>" })`).

```kusto
['vercel']
| where ['level'] >= 50
| where ['name'] startswith "cron."
| project _time, ['name'], ['msg'], ['err.message'], ['err.stack']
| sort by _time desc
```

### Saved query: rules engine errors

Surfaces error/fatal logs from the rules engine (`@repo/rules-engine`, sub-loggers named `rules-engine.*`).

```kusto
['vercel']
| where ['level'] >= 50
| where ['name'] startswith "rules-engine"
| project _time, ['name'], ['msg'], ['err.message'], ['err.stack']
| sort by _time desc
```

Pin both as saved queries in the Axiom dashboard on day one.
