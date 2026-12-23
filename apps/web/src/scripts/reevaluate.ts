import type { ReconcileSummary } from "@repo/db/evaluation"
import type { RuleSetKey } from "@repo/rules-engine/rule-sets"

import { db } from "@repo/db/client"
import { licenseIdsForRuleSet, recreditLicense } from "@repo/db/evaluation"
import { createLogger } from "@repo/logger"
import { RULE_SETS } from "@repo/rules-engine/rule-sets"

const log = createLogger({ name: "scripts.reevaluate" })

const LICENSE_PAGE_SIZE = 100

type CliArgs = {
  readonly state: string
  readonly licenseType: string
  readonly toVersion: number
  readonly dryRun: boolean
}

/**
 * Parse `--key=value` / `--flag` tokens. `pnpm rules:reevaluate -- …` may
 * forward a bare `--` token, which is ignored here.
 */
function parseArgs(argv: readonly string[]): CliArgs {
  const flags = new Map<string, string | boolean>()
  for (const token of argv) {
    if (token === "--" || !token.startsWith("--")) {
      continue
    }
    const body = token.slice(2)
    const eq = body.indexOf("=")
    if (eq === -1) {
      flags.set(body, true)
    } else {
      flags.set(body.slice(0, eq), body.slice(eq + 1))
    }
  }

  const state = flags.get("state")
  const licenseType = flags.get("license-type")
  const toVersionRaw = flags.get("to-version")

  if (typeof state !== "string" || typeof licenseType !== "string") {
    throw new Error(
      "Usage: rules:reevaluate -- --state=CA --license-type=LCSW --to-version=1 [--dry-run]",
    )
  }
  const toVersion = Number(toVersionRaw)
  if (typeof toVersionRaw !== "string" || !Number.isInteger(toVersion)) {
    throw new Error("--to-version must be an integer (e.g. --to-version=1)")
  }

  return {
    dryRun: flags.get("dry-run") === true,
    licenseType,
    state,
    toVersion,
  }
}

class DryRunRollback extends Error {
  readonly summary: ReconcileSummary

  constructor(summary: ReconcileSummary) {
    super("dry run")
    this.summary = summary
  }
}

/**
 * Re-credit one License in its own transaction. A dry run rolls the
 * transaction back, so the counts are real but nothing is written.
 */
const recredit = async ({
  licenseId,
  evaluatedAt,
  dryRun,
}: Readonly<{
  licenseId: string
  evaluatedAt: Date
  dryRun: boolean
}>): Promise<ReconcileSummary> => {
  try {
    return await db.transaction(async (tx) => {
      const summary = await recreditLicense({ evaluatedAt, licenseId, tx })
      if (dryRun) {
        throw new DryRunRollback(summary)
      }
      return summary
    })
  } catch (error) {
    if (error instanceof DryRunRollback) {
      return error.summary
    }
    throw error
  }
}

async function reevaluate(args: CliArgs): Promise<void> {
  const key = `${args.state}-${args.licenseType}`
  if (!(key in RULE_SETS)) {
    throw new Error(
      `No rule set found for "${key}". Known: ${Object.keys(RULE_SETS).join(", ")}`,
    )
  }
  const ruleSet = RULE_SETS[key as RuleSetKey]
  if (ruleSet.version !== args.toVersion) {
    throw new Error(
      `--to-version=${args.toVersion} does not match the deployed ${key} rule set (version ${ruleSet.version}). Deploy the intended rule set first.`,
    )
  }

  const evaluatedAt = new Date()
  const totals = { created: 0, credits: 0, deleted: 0, licenses: 0, updated: 0 }

  for (let offset = 0; ; offset += LICENSE_PAGE_SIZE) {
    const page = await licenseIdsForRuleSet({
      db,
      licenseType: ruleSet.licenseType,
      limit: LICENSE_PAGE_SIZE,
      offset,
      state: ruleSet.state,
    })

    for (const licenseId of page) {
      const summary = await recredit({
        dryRun: args.dryRun,
        evaluatedAt,
        licenseId,
      })
      totals.created += summary.created
      totals.updated += summary.updated
      totals.deleted += summary.deleted
      totals.credits += summary.created + summary.updated
      totals.licenses += 1
    }

    if (page.length < LICENSE_PAGE_SIZE) {
      break
    }
  }

  log
    .withMetadata({ dryRun: args.dryRun, key, ...totals })
    .info(
      args.dryRun
        ? "Dry run complete — no changes written"
        : "Re-evaluation complete",
    )
}

try {
  await reevaluate(parseArgs(process.argv.slice(2)))
} catch (err) {
  log.withError(err).error("rules:reevaluate failed")
  process.exitCode = 1
} finally {
  await db.$client.end()
}
