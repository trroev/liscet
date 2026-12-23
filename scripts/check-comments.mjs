#!/usr/bin/env node
import { execFileSync } from "node:child_process"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import ts from "typescript"

const BASELINE_PATH = "comments-baseline.json"
const SOURCE_GLOBS = [
  "*.ts",
  "*.tsx",
  "*.mts",
  "*.js",
  "*.mjs",
  "*.cjs",
  "*.css",
]
const IGNORED_PREFIXES = ["packages/db/drizzle/"]
const DIRECTIVE =
  /^(?:\/\/\/?|\/\*\*?)\s*(?:biome-ignore|@ts-expect-error|@ts-ignore|@vitest-environment|@boundaries-ignore|[@#]__PURE__|@jsxImportSource|<reference\b)/u

const listSourceFiles = () =>
  execFileSync("git", ["ls-files", "--", ...SOURCE_GLOBS], {
    encoding: "utf8",
  })
    .split("\n")
    .filter(
      (file) =>
        file &&
        existsSync(file) &&
        !IGNORED_PREFIXES.some((prefix) => file.startsWith(prefix)),
    )

const scriptKindOf = (file) => {
  if (file.endsWith(".tsx")) {
    return ts.ScriptKind.TSX
  }
  if (file.endsWith(".ts") || file.endsWith(".mts")) {
    return ts.ScriptKind.TS
  }
  return ts.ScriptKind.JSX
}

const scriptComments = (file, text) => {
  const sourceFile = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKindOf(file),
  )
  const ranges = new Map()
  const collect = (pos) => {
    for (const range of [
      ...(ts.getLeadingCommentRanges(text, pos) ?? []),
      ...(ts.getTrailingCommentRanges(text, pos) ?? []),
    ]) {
      ranges.set(range.pos, text.slice(range.pos, range.end))
    }
  }
  const visit = (node) => {
    if (node.kind === ts.SyntaxKind.JsxText) {
      return
    }
    const children = node.getChildren(sourceFile)
    if (children.length === 0) {
      collect(node.pos)
      return
    }
    for (const child of children) {
      visit(child)
    }
  }
  visit(sourceFile)
  collect(sourceFile.endOfFileToken.pos)
  return [...ranges.values()]
}

const cssComments = (text) => text.match(/\/\*[\s\S]*?\*\//gu) ?? []

const countComments = (file) => {
  const text = readFileSync(file, "utf8")
  const comments = file.endsWith(".css")
    ? cssComments(text)
    : scriptComments(file, text)
  return comments.filter((comment) => !DIRECTIVE.test(comment)).length
}

const countAll = () =>
  Object.fromEntries(
    listSourceFiles()
      .map((file) => [file, countComments(file)])
      .filter(([, count]) => count > 0)
      .sort(([a], [b]) => a.localeCompare(b)),
  )

const readBaseline = () => {
  try {
    return JSON.parse(readFileSync(BASELINE_PATH, "utf8"))
  } catch {
    return {}
  }
}

const writeBaseline = (baseline) => {
  writeFileSync(BASELINE_PATH, `${JSON.stringify(baseline, null, 2)}\n`)
}

const ratchet = (current, baseline) => {
  const next = Object.fromEntries(
    Object.entries(current)
      .map(([file, count]) => [file, Math.min(count, baseline[file] ?? 0)])
      .filter(([, count]) => count > 0),
  )
  writeBaseline(next)
  const remaining = Object.values(next).reduce((sum, count) => sum + count, 0)
  process.stdout.write(
    `Comment baseline ratcheted: ${remaining} comments across ${Object.keys(next).length} files.\n`,
  )
}

const check = (current, baseline) => {
  const files = new Set([...Object.keys(current), ...Object.keys(baseline)])
  const added = []
  const removed = []
  for (const file of files) {
    const count = current[file] ?? 0
    const allowed = baseline[file] ?? 0
    if (count > allowed) {
      added.push(`  ${file}: ${count} comments, baseline allows ${allowed}`)
    } else if (count < allowed) {
      removed.push(
        `  ${file}: ${count} comments, baseline still allows ${allowed}`,
      )
    }
  }
  if (added.length > 0) {
    process.stderr.write(
      `Comments are banned (see CODING_STANDARDS.md). Say it in code, a test name, an ADR or an issue instead:\n${added.join("\n")}\n`,
    )
  }
  if (removed.length > 0) {
    process.stderr.write(
      `Comments were removed; lock that in with \`pnpm comments:ratchet\`:\n${removed.join("\n")}\n`,
    )
  }
  if (added.length > 0 || removed.length > 0) {
    process.exit(1)
  }
}

const main = () => {
  const current = countAll()
  const baseline = readBaseline()
  if (process.argv.includes("--ratchet")) {
    ratchet(current, baseline)
    return
  }
  check(current, baseline)
}

main()
