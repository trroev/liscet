import { spawnSync } from "node:child_process"
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { relative } from "node:path/posix"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

const ROOT = fileURLToPath(new URL("..", import.meta.url))
const RULE = "lint/style/noRestrictedImports"

const MESSAGES = {
  alias: "must not import via the `~/features/*` alias",
  chrome: "@repo/chrome must not import from any app",
  foundation: "Foundation packages (utils, env, logger) must not import",
  relative: "Relative imports must stay inside the feature",
  rulesEngine: "@repo/rules-engine is pure TypeScript",
  seeder: "@repo/db-seed is a CLI-only seeder",
  ui: "@repo/ui must not depend on @repo/chrome or any app",
}

const withSubpath = (name) => [name, `${name}/sample`]

const rejected = (file, message, specifiers) =>
  specifiers.map((specifier) => ({ file, message, specifier }))

const allowed = (file, specifiers) => rejected(file, null, specifiers)

const FEATURE = "apps/web/src/features/courses"

const FEATURE_FOLDERS = [
  FEATURE,
  `${FEATURE}/lib`,
  `${FEATURE}/components/CourseForm`,
  `${FEATURE}/components/CourseForm/parts`,
]

const foldersUpToFeature = (folder) =>
  folder === FEATURE
    ? [folder]
    : [folder, ...foldersUpToFeature(dirname(folder))]

const importPath = (folder, target) => {
  const path = relative(folder, target)
  return path.startsWith("..") ? path : `./${path}`
}

const featureSamples = FEATURE_FOLDERS.flatMap((folder) => {
  const file = `${folder}/sample.ts`
  return [
    ...rejected(file, MESSAGES.alias, [
      ...withSubpath("~/features"),
      ...withSubpath("~/app"),
    ]),
    ...rejected(
      file,
      MESSAGES.relative,
      [
        "apps/web/src/features",
        "apps/web/src/features/licenses/lib/format",
        "apps/web/src/app/page",
      ].map((target) => importPath(folder, target))
    ),
    ...rejected(file, MESSAGES.seeder, withSubpath("@repo/db-seed")),
    ...allowed(
      file,
      foldersUpToFeature(folder).map((parent) =>
        importPath(folder, `${parent}/types`)
      )
    ),
  ]
})

const webAppSamples = [
  ...[
    "apps/web/src/sample.ts",
    "apps/web/src/app/sample.ts",
    "apps/web/src/components/sample.ts",
    "apps/web/src/lib/sample.ts",
    "apps/web/test/sample.ts",
  ].flatMap((file) =>
    rejected(file, MESSAGES.seeder, withSubpath("@repo/db-seed"))
  ),
  ...allowed("apps/web/src/scripts/sample.ts", withSubpath("@repo/db-seed")),
]

const packageSamples = [
  ...["utils", "env", "logger"].flatMap((name) =>
    rejected(
      `packages/${name}/src/sample.ts`,
      MESSAGES.foundation,
      [
        "@repo/ui",
        "@repo/chrome",
        "@repo/auth",
        "@repo/db",
        "@repo/rules-engine",
        "@repo/emails",
        "@repo/db-seed",
      ].flatMap(withSubpath)
    )
  ),
  ...rejected("packages/ui/src/sample.ts", MESSAGES.ui, [
    ...withSubpath("@repo/chrome"),
    "../../../apps/web/src/lib/sample",
  ]),
  ...rejected("packages/chrome/src/sample.ts", MESSAGES.chrome, [
    "../../../apps/web/src/lib/sample",
  ]),
  ...rejected(
    "packages/rules-engine/src/sample.ts",
    MESSAGES.rulesEngine,
    [
      "next",
      "react",
      "react-dom",
      "@repo/ui",
      "@repo/chrome",
      "@repo/auth",
      "@repo/db",
    ].flatMap(withSubpath)
  ),
]

const lint = (linted) => {
  const cwd = mkdtempSync(join(tmpdir(), "biome-import-rules-"))
  try {
    for (const name of ["biome.json", ".gitignore"]) {
      copyFileSync(join(ROOT, name), join(cwd, name))
    }
    symlinkSync(join(ROOT, "node_modules"), join(cwd, "node_modules"))
    const files = Map.groupBy(linted, ({ file }) => file)
    for (const [file, imports] of files) {
      mkdirSync(join(cwd, dirname(file)), { recursive: true })
      writeFileSync(
        join(cwd, file),
        imports.map(({ specifier }) => `import "${specifier}"\n`).join("")
      )
    }
    const { stderr, stdout } = spawnSync(
      join(ROOT, "node_modules/.bin/biome"),
      ["lint", "--reporter=json", "--max-diagnostics=none"],
      { cwd, encoding: "utf8" }
    )
    if (!stdout) {
      throw new Error(`Biome printed no report:\n${stderr}`)
    }
    const errors = JSON.parse(stdout).diagnostics.filter(
      ({ category, severity }) => category === RULE && severity === "error"
    )
    return ({ file, specifier }) => {
      const line =
        files.get(file).findIndex((entry) => entry.specifier === specifier) + 1
      return errors
        .filter(
          ({ location }) =>
            location.path === file && location.start.line === line
        )
        .map(({ message }) => message)
    }
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}

const samples = [...featureSamples, ...webAppSamples, ...packageSamples]
const messagesFor = lint(samples)

const titled = (entries) =>
  entries.map((sample) => [sample.specifier, sample.file, sample])

describe("noRestrictedImports", () => {
  it.each(titled(samples.filter(({ message }) => message)))(
    "rejects %s in %s",
    (_specifier, _file, sample) => {
      expect(messagesFor(sample)).toEqual([
        expect.stringContaining(sample.message),
      ])
    }
  )

  it.each(titled(samples.filter(({ message }) => !message)))(
    "allows %s in %s",
    (_specifier, _file, sample) => {
      expect(messagesFor(sample)).toEqual([])
    }
  )
})
