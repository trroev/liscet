# Rulesets

Trunk-based, solo maintainer (ADR 0003): `main` is the only long-lived branch, and short-lived branches are squash-merged into it. Squash-only is a GitHub repo merge setting, not part of the ruleset. A PR to `main` only has to pass CI; no review or commit signing is required.

`main.json` is the one ruleset. It has no bypass actors, requires the five CI checks (`Lint`, `Typecheck`, `Test`, `Coverage`, `E2E`) to pass and be up to date, and blocks force-pushes and deletion of `main`.

Nothing applies the JSON automatically. Apply it by hand, and re-apply after any edit:

```sh
# create (first time)
gh api --method POST repos/{owner}/{repo}/rulesets --input .github/rulesets/main.json
# update (find <id> with: gh api repos/{owner}/{repo}/rulesets)
gh api --method PUT repos/{owner}/{repo}/rulesets/<id> --input .github/rulesets/main.json
```

The first time, also delete the old `main: merge protection`, `main: review` and `tags: protection` rulesets on GitHub; they enforce review and signing until removed.

The required-check names must exactly match the job `name:` values in `.github/workflows/ci.yml`. Rename a job, and update and re-apply this ruleset in the same change.
