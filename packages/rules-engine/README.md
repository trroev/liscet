# @repo/rules-engine

Decides how much continuing-education credit a **Course** earns toward a **License**, and how far a License is toward renewal. Terms follow [`GLOSSARY.md`](../../GLOSSARY.md).

## Design

**Typed config plus one shared evaluator.** Each **Rule Set** is a TypeScript object of type `RuleSet` (`src/types/RuleSet`) that describes its **Requirements** as data: total CE Hours, **Category Minimums**, format constraints, approving-body caps, **Special Requirements** and the **Carry-over** limit. The evaluators interpret every Rule Set the same way. Nothing here is state-specific code.

**Pure.** The package has no Next.js, database or network imports, and may depend only on foundation packages (see [Import boundaries](../../README.md#import-boundaries)). Every function is synchronous and deterministic: wall-clock values (`evaluatedAt`, `today`) are passed in. That makes it independently testable.

**Constrain the shape.** The `RuleSet` type is deliberately not a DSL. When a state needs something the type can't express, extend the type on purpose, with a new field and tests, and never squeeze the requirement into an existing field. Closed unions (`SubjectCategory`, `ApprovingBody`, `CourseFormat`) are part of that: a new value is an edit to `src/types/RuleSet`, never a free-form string.

**Rule Sets are reviewed code.** Each Rule Set is written up in [`docs/rule-sets/`](../../docs/rule-sets/README.md) first and encoded only after the state's therapist partner confirms it. Partners suggest changes and the developer merges them as code, with diffs and tests (ADR 0002).

## API

Modules are imported by path (`@repo/rules-engine/<dir>/<name>`). There is no root barrel.

| Import | Purpose |
| --- | --- |
| `evaluators/evaluateCourse` | `evaluateCourse({ course, license, ruleSet, evaluatedAt })` returns the **Course Credit** one Course earns toward one License, or `null` when it earns nothing (format not accepted, no positive hours, or completed before the **Renewal Cycle** under a Rule Set that allows no **Carry-over**). |
| `evaluators/summarizeLicense` | `summarizeLicense({ license, credits, today, ruleSet })` aggregates a License's Course Credits into the `ProgressSummary` the dashboard shows. |
| `rule-sets` | `RULE_SETS`, every shipped Rule Set keyed by `${state}-${licenseType}`. |
| `types/*` | Imported by directory under `src/types/`, such as `@repo/rules-engine/types/RuleSet`. A directory can export more than the type it is named after: the closed unions above, and the arrays they derive from (such as `SUBJECT_CATEGORIES`), come from `types/RuleSet`. |

## Semantics

- **Courses belong to the Practitioner, not to a License.** One Course is evaluated against each of the Practitioner's Active Licenses and can produce a Course Credit for each.
- **Course Credits are persisted; progress is derived.** The app stores the result of `evaluateCourse`, stamped with the **Rule Set Version** it was evaluated under. `summarizeLicense` runs on every read and is never stored.
- **Rule Set Versions are immutable.** A Rule Set changes by bumping `version`. Existing Course Credits keep the version they were evaluated under until they are deliberately re-evaluated with `pnpm --filter web rules:reevaluate --state=<state> --license-type=<type> --to-version=<n>` (add `--dry-run` to preview).
- **Evaluation happens on write.** The app evaluates when a Course is logged or edited (against every Active License) and when a License is added or edited (every existing Course against that License), inside the write's transaction (`@repo/db/evaluation`): if evaluation fails, the write rolls back. Inactive Licenses, and Licenses with no shipped Rule Set, earn no credit.
- **Every qualifying Course counts toward the total.** A Course with an accepted format and positive hours inside the Renewal Cycle earns credit toward total CE Hours whatever its subject categories. Its categories only decide which **Category Minimums** and **Special Requirements** it also advances, so a Course Credit's credited categories may be empty. A Course from before the cycle earns nothing unless the Rule Set allows Carry-over (`carryOverMaxHours: null` means none), and then at most that many hours. Max caps then limit how much of that credit the total includes. (Rule Set version 2. Version 1 credited only Courses tagged with a required category, and credited pre-cycle Courses in full.)
- **Max caps limit the total.** Hours over a `max-hours` or `max-fraction` cap, on a format or an **Approving Body**, don't count toward `totalCreditedHours`, so a License can't be complete because of them. A `max-fraction` is a fraction of the Rule Set's `totalHours`. The total is the most hours that fit under every cap, so hours over two caps are left out once. That is exact only while caps of the same kind are separate or nested: two format caps that partly overlap could let too many hours through, so `rule-sets.test.ts` rejects a shipped Rule Set that has them. An exceeded cap is reported with `satisfied: false` and its full, uncapped hours. Caps never reduce the hours counted toward a Category Minimum, a Special Requirement or a `min-hours` format constraint; an unmet `min-hours` constraint keeps the License incomplete.
- **One Course, many categories.** A Course Credit contributes its full credited hours to every category it credits, so one Course can advance several Category Minimums at once; it counts once toward the total, within any max caps.
- **Special Requirements are gated and windowed.** A Special Requirement is owed only when the License's reactivation date (or, failing that, its issue date) is on or after the requirement's `effectiveFrom`. A recurring one counts only credit earned in its current recurrence window, which runs independently of the **Renewal Cycle**. The window does not limit whether a Course earns credit, only which credit counts toward the minimum.
- **Renewal dates come from the License.** The renewal date is the License's `expiresAt`, the end of its **Renewal Cycle**, never wall-clock time.
