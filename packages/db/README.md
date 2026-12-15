# `@repo/db`

Drizzle schema, migrations and the shared Postgres client, plus every read and
write the app makes against them.

**Layer position:** mid. Imports from foundation packages only (`@repo/env`,
`@repo/logger`) and the pure `@repo/rules-engine`.
Consumed by `@repo/auth` and `apps/web`.

## Exports

| Subpath | Owns |
|---|---|
| `@repo/db/client` | `db`: Drizzle over one `pg` pool per process, with the full schema. The pool logs, rather than throws, when Postgres closes an idle connection (e.g. Neon scaling to zero) |
| `@repo/db/practitioner` | `forPractitioner({ db, practitionerId })`, the Practitioner-scoped reads (Licenses, Courses with subject categories, Course Credits, certificates, and the distinct Provider and title suggestions for logging a Course); the `practitionerById` and `slugTaken` lookups; and the Practitioner's writes: `logCourse`, `updateCourse`, `deleteCourse`, `addLicense`, `updateLicense`, `removeLicense`, `completeOnboarding`, `setDeletedAt` |
| `@repo/db/practitioner-purge` | The Practitioner purge cron's read (Practitioners whose soft-delete mark is past a cutoff, with their certificate pathnames, paged by id) and its write, `purgePractitioner`, which deletes the `user` row only while the mark is still past the cutoff |
| `@repo/db/notifications` | The notification cron's reads (every Active License with its Practitioner, paged, and `notificationLogged` for idempotency) and its write, `recordNotification` |
| `@repo/db/evaluation` | The credit-evaluation service (`recreditCourse`, `recreditLicense`), its pure mappers, `licenseIdsForRuleSet` for the reevaluate script, and `summarizeLicenseFromRows`, which runs the rules engine over a License's persisted Course Credits |
| `@repo/db/testing` | The PGlite harness and fixture builders, for other packages' integration tests |
| `@repo/db/types/*` | `Database` (any Drizzle handle over the schema, including PGlite and transactions) and the row types callers see, imported by directory under `src/types/`. A directory can export more than one type: `CourseCreditWithLicense`, a `CourseCredit` with its License, comes from `@repo/db/types/CourseCredit` |
| `@repo/db/schema` | Every table: BetterAuth's and the domain's, plus `schema` / `Schema` |
| `@repo/db/schema/auth` | The BetterAuth tables only (`user`, `session`, `account`, `verification`) |

## Reads

Every read takes `db` explicitly, so the same function runs against the shared
client, a PGlite test database or a transaction. `forPractitioner` scopes every
query by Practitioner id, including credits and certificates looked up by a
caller-supplied id: another Practitioner's rows come back empty or
`not-found`. The notification and Practitioner purge reads are the deliberate
cross-Practitioner paths: both feed crons that act for the system. The
category lists (`subjectCategories`, `creditedCategories`) are `text[]`
columns, read as arrays.

## Writes and credit evaluation

Each write that changes what a Course earns opens one transaction, makes its
change, then re-credits inside it: `logCourse` and `updateCourse` call `recreditCourse` (the
Course against every Active License), and `addLicense`, `updateLicense` and
`completeOnboarding` call `recreditLicense` (every Course against the
License). `removeLicense` needs no re-credit: the License's Course Credits
cascade with it. Re-crediting deletes the scope's stale Course Credits and upserts
the current ones, sequentially, and throws on failure, so a failed evaluation
rolls the whole write back and the caller sees the error. The Renewal Cycle
comes only from the Rule Set, for evaluation and for the summary's renewal
date alike; a License stores none. Writes are owner-scoped by construction: `updateLicense`
filters its `UPDATE` on the Practitioner id and returns `null` for a License
the Practitioner does not hold, and `removeLicense` returns `false` for one.
`addLicense` returns `duplicate`, with nothing written, when the Practitioner
already holds a License with that state and license type. `completeOnboarding`
returns `slug-taken` when another Practitioner holds the slug, with nothing
written.

## Schema ownership

drizzle-kit is the only migration system. It owns every table in
`src/schema`, and `drizzle/0000_baseline.sql` creates the whole schema from an
empty database. Change a table in `src/schema`, run
`pnpm --filter @repo/db db:generate`, and commit the new migration with it;
`pnpm migrate` applies pending migrations (the Vercel build runs it before
`next build`). `src/schema/migrations.test.ts` fails when the schema has
changes no migration covers.

- **BetterAuth tables** (`src/schema/auth.ts`). Regenerate them from
  BetterAuth's options with `pnpm --filter @repo/auth db:generate`, then
  generate the migration as above. The `user` row is the Practitioner: its
  `slug`, `timezone` and `deletedAt` are BetterAuth additional fields
  declared in `createAuth`.
- **Domain tables** (`src/schema/domain.ts`: `licenses`, `courses`,
  `course_credits`, `notification_log`). Calendar dates (issued, expiry,
  reactivation, completion) are `date` columns read as a `Date` at UTC
  midnight; `sentForDate` is read as its `YYYY-MM-DD` string. `numeric`
  columns are read as numbers.
- **Deletes cascade.** Every domain FK is `ON DELETE CASCADE`: deleting a
  Practitioner (the BetterAuth `user` row) removes their Licenses, Courses and
  notification log, and deleting a License or Course removes its Course
  Credits (and a License its notifications). `src/schema/cascades.test.ts`
  covers it.
- **Certificates** are a nullable `certificate_blob_pathname` on `courses`,
  pointing into the single private Blob store. The database cannot delete a
  blob, so whatever deletes a Course must delete its blob too, with the
  private token: `deleteCourse` returns the pathname for that, and
  `updateCourse` returns the one an edit replaced or removed. The
  Practitioner hard delete reads their Courses' pathnames with
  `practitionersDueForPurge` and deletes the blobs before `purgePractitioner`
  deletes the `user` row, since the cascade leaves the blobs behind.

## Testing

Tests run against [PGlite](https://pglite.dev), an in-process Postgres.
`src/testing/create-test-database.ts` builds the full schema in a fresh
in-memory database (call it once per test file, in `beforeAll`), and
`src/testing/fixtures.ts` has small builders for a Practitioner, License,
Course and Course Credit. Test files run one at a time (`fileParallelism: false`): each boots its own PGlite instance and generates the schema, which starves CI runners when done in parallel. The harness lives here rather than in
`@repo/testing`, which depends on `@repo/auth` and so on this package; other
packages import it as `@repo/db/testing` (`@repo/db-seed` does). No real
database or `DATABASE_URL` is needed. Rollback tests make evaluation fail by
wrapping `evaluateCourse` in a `vi.fn` and throwing once.

`packages/db` is coverage-gated in Codecov alongside `rules-engine` (ADR 0003).
`src/client` and `src/testing` are excluded from coverage.
