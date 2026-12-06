# Drizzle instead of Payload

liscet was forked from a Payload starter, so Payload served both as the CMS for marketing copy and as the backend for the domain (Licenses, Courses, Course Credits, notification log). We are removing Payload entirely. Drizzle and BetterAuth now own the whole database: one schema in `packages/db`, and one drizzle-kit migration history that starts from a fresh baseline. No one needs a data GUI. The developer operates the system through Drizzle Studio or the Neon console, and Rule Sets stay as reviewed TypeScript in `packages/rules-engine`. Without an admin GUI, Payload's remaining value didn't justify running two identity systems, two migration systems, two Blob paths, generated types, and credit evaluation hidden in hooks.

## Considered Options

- **Payload as both CMS and backend (the status quo).** Rejected: four pages of copy and one operator don't need a CMS or an admin GUI, and every domain write paid the dual-system cost above.
- **Keep Payload for the domain, drop only the CMS pages.** Rejected: this only makes sense if someone other than the developer needs a GUI, and nobody does, in v1 or v2.
- **Rule Sets edited in the CMS by therapist partners (the planned v2 idea).** Rejected: rule changes need diffs, tests and versioning. Partners suggest changes and the developer merges them as code.

## Consequences

- There is no Admin concept: no role, no `isAdmin` check, no `/admin`.
- Access control is a server-only data-access layer. Every function takes the current Practitioner's id and filters by it. There is no row-level security.
- Credit evaluation is an explicit call inside the same transaction as any write to a Course or License. It is not a hook.
- Deletion cascades through foreign keys (`ON DELETE CASCADE`). No cascade hooks.
- All site copy (landing, about, contact, disclaimer, privacy) is MDX in the repo, so changing copy means a deploy.
- There is one private Blob store, for certificates and exports. Avatar uploads are dropped in favour of initials or the OAuth profile image.
