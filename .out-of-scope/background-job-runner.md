# Background job runner

Liscet runs its background work as daily Vercel Crons (renewal reminders, hard deletes, export expiry) and re-evaluates Course Credits with the manual `rules:reevaluate` CLI. It has no job runner such as Inngest or Trigger.dev.

## Why this is out of scope

**Nothing needs it yet.** Reminders go out once a day at 13:00 UTC, which is 6 am Pacific and 8–9 am Eastern. That suits the four states that ship today. Reminder dates already follow each License's own time zone, so only the send time is fixed.

**Re-evaluation is rare.** It only follows a new Rule Set Version, and the CLI handles it in pages, with a dry run.

**It's a vendor decision.** A runner would bring an outside service, its cost, new secrets and an ADR, for a handful of allowlisted Practitioners (ADR 0004).

## When to revisit

Reconsider when any of these happens:

- Rule Set Versions change often enough that running the CLI by hand is a chore.
- A re-evaluation takes too long, or fails partway and needs to resume.
- Practitioners join whose local time makes 13:00 UTC a bad time to send, or one daily batch no longer finishes reliably.

Start with an ADR that picks the engine. For local-time reminders alone, an hourly cron that picks the Practitioners whose send hour has arrived needs no new dependency. #186 has a fuller brief.

## Prior requests

- #186: "Background job runner for re-evaluation and local-time notifications"
