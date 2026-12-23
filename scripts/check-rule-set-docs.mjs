#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs"

import { RULE_SETS } from "../packages/rules-engine/src/rule-sets/index.ts"

const DOCS_DIR = "docs/rule-sets"
const VERSION = /\*\*Version:\*\* (?<version>\d+)/u

const findProblem = ([key, ruleSet]) => {
  const doc = `${DOCS_DIR}/${key.toLowerCase()}.md`
  if (!existsSync(doc)) {
    return `  ${key}: no state doc at ${doc}`
  }
  const version = readFileSync(doc, "utf8").match(VERSION)?.groups.version
  if (version === undefined) {
    return `  ${doc}: no version in its header line`
  }
  if (Number(version) !== ruleSet.version) {
    return `  ${doc}: says version ${version}, but ${key} is encoded as version ${ruleSet.version}`
  }
  return null
}

const main = () => {
  const problems = Object.entries(RULE_SETS).map(findProblem).filter(Boolean)
  if (problems.length > 0) {
    process.stderr.write(
      `State docs must match their encoded Rule Sets:\n${problems.join("\n")}\n`,
    )
    process.exit(1)
  }
}

main()
