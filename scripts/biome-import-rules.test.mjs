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
import { basename, dirname, join } from "node:path"
import { relative } from "node:path/posix"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

const ROOT = fileURLToPath(new URL("..", import.meta.url))
const CATEGORIES = ["lint/style/noRestrictedImports", "plugin"]
const LINKED_FOLDERS = ["node_modules", "tooling/biome"]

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

const samplesFor = ({ files, message, specifiers }) =>
  files.flatMap((file) =>
    specifiers.map((specifier) => ({ file, message, specifier }))
  )

const rejected = ({ files, message, specifiers }) =>
  samplesFor({ files, message, specifiers })

const allowed = ({ files, specifiers }) =>
  samplesFor({ files, message: null, specifiers })

const asDynamicImports = (entries) =>
  entries.map((sample) => ({
    ...sample,
    file: join(dirname(sample.file), `dynamic-${basename(sample.file)}`),
    isDynamic: true,
  }))

const importStatement = ({ isDynamic, specifier }) =>
  isDynamic ? `import("${specifier}")\n` : `import "${specifier}"\n`

const filesIn = (folder) => [`${folder}/sample.ts`, `${folder}/sample.tsx`]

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

const importPath = ({ folder, target }) => {
  const path = relative(folder, target)
  return path.startsWith("..") ? path : `./${path}`
}

const featureSamples = FEATURE_FOLDERS.flatMap((folder) => {
  const files = filesIn(folder)
  const relativeImports = [
    ...rejected({
      files,
      message: MESSAGES.relative,
      specifiers: [
        "apps/web/src/features",
        "apps/web/src/features/licenses/lib/format",
        "apps/web/src/app/page",
      ].map((target) => importPath({ folder, target })),
    }),
    ...allowed({
      files,
      specifiers: foldersUpToFeature(folder).map((parent) =>
        importPath({ folder, target: `${parent}/types` })
      ),
    }),
  ]
  return [
    ...relativeImports,
    ...asDynamicImports(relativeImports),
    ...rejected({
      files,
      message: MESSAGES.alias,
      specifiers: [...withSubpath("~/features"), ...withSubpath("~/app")],
    }),
    ...rejected({
      files,
      message: MESSAGES.seeder,
      specifiers: withSubpath("@repo/db-seed"),
    }),
  ]
})

const DEEPER_FOLDER = `${FEATURE}/components/CourseForm/parts/fields`

const deeperFeatureSamples = rejected({
  files: filesIn(DEEPER_FOLDER),
  message: MESSAGES.relative,
  specifiers: [
    importPath({
      folder: DEEPER_FOLDER,
      target: "apps/web/src/features/licenses/lib/format",
    }),
  ],
})

const webAppSamples = [
  ...rejected({
    files: [
      "apps/web/src",
      "apps/web/src/app",
      "apps/web/src/components",
      "apps/web/src/lib",
      "apps/web/test",
    ].flatMap(filesIn),
    message: MESSAGES.seeder,
    specifiers: withSubpath("@repo/db-seed"),
  }),
  ...allowed({
    files: filesIn("apps/web/src/scripts"),
    specifiers: withSubpath("@repo/db-seed"),
  }),
]

const packageFiles = (name) =>
  [`packages/${name}/src`, `packages/${name}/src/nested`].flatMap(filesIn)

const packageSamples = [
  ...rejected({
    files: ["utils", "env", "logger"].flatMap(packageFiles),
    message: MESSAGES.foundation,
    specifiers: [
      "@repo/ui",
      "@repo/chrome",
      "@repo/auth",
      "@repo/db",
      "@repo/rules-engine",
      "@repo/emails",
      "@repo/db-seed",
    ].flatMap(withSubpath),
  }),
  ...rejected({
    files: packageFiles("ui"),
    message: MESSAGES.ui,
    specifiers: [
      ...withSubpath("@repo/chrome"),
      "../../../apps/web/src/lib/sample",
    ],
  }),
  ...rejected({
    files: packageFiles("chrome"),
    message: MESSAGES.chrome,
    specifiers: ["../../../apps/web/src/lib/sample"],
  }),
  ...rejected({
    files: packageFiles("rules-engine"),
    message: MESSAGES.rulesEngine,
    specifiers: [
      "next",
      "react",
      "react-dom",
      "@repo/ui",
      "@repo/chrome",
      "@repo/auth",
      "@repo/db",
    ].flatMap(withSubpath),
  }),
]

const lint = (linted) => {
  const cwd = mkdtempSync(join(tmpdir(), "biome-import-rules-"))
  try {
    for (const name of ["biome.json", ".gitignore"]) {
      copyFileSync(join(ROOT, name), join(cwd, name))
    }
    for (const folder of LINKED_FOLDERS) {
      mkdirSync(join(cwd, dirname(folder)), { recursive: true })
      symlinkSync(join(ROOT, folder), join(cwd, folder))
    }
    const files = Map.groupBy(linted, ({ file }) => file)
    for (const [file, imports] of files) {
      mkdirSync(join(cwd, dirname(file)), { recursive: true })
      writeFileSync(join(cwd, file), imports.map(importStatement).join(""))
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
      ({ category, severity }) =>
        CATEGORIES.includes(category) && severity === "error"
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

const samples = [
  ...featureSamples,
  ...deeperFeatureSamples,
  ...webAppSamples,
  ...packageSamples,
]
const messagesFor = lint(samples)

const titled = (entries) =>
  entries.map((sample) => [sample.specifier, sample.file, sample])

describe("import rules", () => {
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
