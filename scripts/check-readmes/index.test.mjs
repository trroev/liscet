import { execFileSync, spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, describe, expect, it } from "vitest"

const SCRIPT = fileURLToPath(new URL("index.mjs", import.meta.url))

const ROOT_README = [
  "# Fixture",
  "",
  "```",
  "fixture/",
  "└── packages/",
  "    ├── env/    # no root export",
  "    └── ui/     # components",
  "```",
  "",
].join("\n")

const BASE_FILES = {
  "README.md": ROOT_README,
  "package.json": JSON.stringify({ name: "fixture" }),
  "packages/env/package.json": JSON.stringify({
    name: "@repo/env",
    exports: { "./*": "./src/*.ts" },
  }),
  "packages/env/src/app.ts": "export const appEnv = {}\n",
  "packages/ui/package.json": JSON.stringify({
    name: "@repo/ui",
    exports: {
      ".": { browser: "./src/browser.ts", default: "./src/node.ts" },
      "./gone": "./src/gone.ts",
      "./half": { browser: "./src/browser.ts", default: "./src/gone.ts" },
      "./components/*": "./src/components/*/index.ts",
    },
  }),
  "packages/ui/src/browser.ts": "export const isBrowser = true\n",
  "packages/ui/src/node.ts": "export const isBrowser = false\n",
  "packages/ui/src/components/Button/index.ts":
    "export const buttonStyles = {}\n",
}

const directories = []

const runCheck = (files) => {
  const cwd = mkdtempSync(join(tmpdir(), "check-readmes-"))
  directories.push(cwd)
  for (const [file, text] of Object.entries({ ...BASE_FILES, ...files })) {
    mkdirSync(join(cwd, dirname(file)), { recursive: true })
    writeFileSync(join(cwd, file), text)
  }
  execFileSync("git", ["init", "--quiet"], { cwd })
  execFileSync("git", ["add", "--all", "--force"], { cwd })
  const { status, stderr } = spawnSync(process.execPath, [SCRIPT], {
    cwd,
    encoding: "utf8",
  })
  return { status, stderr }
}

const PASSED = { status: 0, stderr: "" }

const failedWith = (...problems) => ({
  status: 1,
  stderr: expect.stringMatching(
    new RegExp(
      `:\\n${problems.map((problem) => RegExp.escape(`  ${problem}`)).join("\\n")}\\n`,
      "u",
    ),
  ),
})

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe("relative links", () => {
  it.each([
    ["a file", "[env](../env/package.json)"],
    ["a directory", "[env](../env/)"],
    ["a heading in a file", "[tree](../../README.md#fixture)"],
    ["the repo root", "[root](../../)"],
    ["a path from the repo root", "[env](/packages/env/package.json)"],
    ["an external site", "[site](https://example.com/missing.md)"],
    ["a heading on the page", "[below](#below)"],
    ["a link shown as code", "`[gone](./gone.md)`"],
    ["a target in angle brackets", "[env](<../env/package.json>)"],
    ["a URL-encoded target", "[env](../env/package%2Ejson)"],
    ["a footnote", "Text.[^1]\n\n[^1]: See this note."],
  ])("passes %s", (_, text) => {
    expect(runCheck({ "packages/ui/README.md": text })).toEqual(PASSED)
  })

  it("passes a target with parentheses in its path", () => {
    expect(
      runCheck({
        "packages/ui/README.md": "[page](./app/(legal)/page.tsx)",
        "packages/ui/app/(legal)/page.tsx": "",
      }),
    ).toEqual(PASSED)
  })

  it("fails a target that doesn't exist, inline or by reference", () => {
    expect(
      runCheck({
        "packages/ui/README.md":
          "# ui\n\nSee [`env`](../env/gone.md#top).\n\n[ref]: ./gone.md\n",
      }),
    ).toEqual(
      failedWith(
        "packages/ui/README.md:3: broken link ../env/gone.md#top",
        "packages/ui/README.md:5: broken link ./gone.md",
      ),
    )
  })

  it("fails a target whose case differs from the file", () => {
    expect(
      runCheck({ "packages/ui/README.md": "[env](../env/Package.json)" }),
    ).toEqual(
      failedWith("packages/ui/README.md:1: broken link ../env/Package.json"),
    )
  })

  it("passes a target inside the vendored agent skills", () => {
    expect(
      runCheck({
        ".claude/skills/some-skill/SKILL.md": "",
        "packages/ui/README.md":
          "[skill](/.claude/skills/some-skill/SKILL.md) [all](/.claude/skills)",
      }),
    ).toEqual(PASSED)
  })

  it("leaves the vendored agent skills alone", () => {
    expect(
      runCheck({ ".claude/skills/some-skill/README.md": "[gone](./gone.md)" }),
    ).toEqual(PASSED)
  })
})

describe("@repo/* import paths", () => {
  it.each([
    "@repo/ui",
    "@repo/env",
    "@repo/ui/components/Button",
    "@repo/ui/components/<Name>",
    "@repo/ui/components/*",
    "@repo/env/app",
    "@repo/ui/{components/Button,components/<Name>}",
    "@repo/{ui,env}",
  ])("passes %s", (specifier) => {
    expect(
      runCheck({ "packages/ui/README.md": `Import \`${specifier}\`.` }),
    ).toEqual(PASSED)
  })

  it.each([
    ["an unknown package", "@repo/gone"],
    ["a path of an unknown package", "@repo/gone/app"],
    ["a path missing from exports", "@repo/ui/utils/cn"],
    ["an exact export with no file", "@repo/ui/gone"],
    ["an export with no file for one condition", "@repo/ui/half"],
    ["a wildcard match with no file", "@repo/ui/components/Gone"],
    ["a placeholder no export fits", "@repo/ui/utils/<name>"],
  ])("fails %s", (_, specifier) => {
    expect(
      runCheck({
        "packages/ui/README.md": `# ui\n\nImport \`${specifier}\`.`,
      }),
    ).toEqual(
      failedWith(`packages/ui/README.md:3: unresolvable import ${specifier}`),
    )
  })

  it("fails only the missing members of a brace list", () => {
    expect(
      runCheck({
        "packages/ui/README.md":
          "`@repo/env/{app,gone}` and `@repo/{ui,missing}`",
      }),
    ).toEqual(
      failedWith(
        "packages/ui/README.md:1: unresolvable import @repo/env/gone",
        "packages/ui/README.md:1: unresolvable import @repo/missing",
      ),
    )
  })

  it("prefers an exact export, then the longest wildcard", () => {
    expect(
      runCheck({
        "packages/ui/package.json": JSON.stringify({
          name: "@repo/ui",
          exports: {
            "./*": "./src/*.ts",
            "./components/*": "./src/components/*/index.ts",
            "./components/Special": "./src/node.ts",
          },
        }),
        "packages/ui/README.md":
          "`@repo/ui/components/Special` `@repo/ui/components/Button`",
      }),
    ).toEqual(PASSED)
  })

  it("fails a path in a code block", () => {
    expect(
      runCheck({
        "packages/ui/README.md":
          '```ts\nimport { env } from "@repo/env/gone"\n```\n',
      }),
    ).toEqual(
      failedWith("packages/ui/README.md:2: unresolvable import @repo/env/gone"),
    )
  })
})

describe("camelCase and PascalCase names", () => {
  it.each([
    ["a name in source", "`buttonStyles`"],
    ["a name in config", "`packageManager`"],
    ["a name in a file path", "`SignInForm`"],
    ["a made-up name outside code", "madeUpName"],
    ["ordinary words in code", "`Button` `DATABASE_URL` `pnpm dev` `PDFs`"],
  ])("passes %s", (_, text) => {
    expect(
      runCheck({
        "biome.json": '{ "packageManager": "pnpm" }',
        "packages/ui/src/SignInForm/index.ts": "",
        "packages/ui/README.md": text,
      }),
    ).toEqual(PASSED)
  })

  it.each(["madeUpName", "MadeUpName", "useSSOLogin", "OAuthThing"])(
    "fails %s in backticks and in a code block",
    (name) => {
      expect(
        runCheck({
          "packages/ui/README.md": `Call \`${name}()\`.\n\n\`\`\`ts\n${name}()\n\`\`\`\n`,
        }),
      ).toEqual(
        failedWith(
          `packages/ui/README.md:1: unknown name ${name}`,
          `packages/ui/README.md:4: unknown name ${name}`,
        ),
      )
    },
  )

  it.each([
    ["fenced with tildes", "~~~ts\nmadeUpName()\n~~~"],
    ["opened on a bullet's line", "- ```ts\n  madeUpName()\n  ```\n\nText.\n"],
    [
      "opened on a numbered item's line",
      "1. ```ts\n   madeUpName()\n   ```\n\nText.\n",
    ],
  ])("fails a name in a code block %s", (_, text) => {
    expect(runCheck({ "packages/ui/README.md": text })).toEqual(
      failedWith("packages/ui/README.md:2: unknown name madeUpName"),
    )
  })

  it("fails a name that is only part of a longer one", () => {
    expect(runCheck({ "packages/ui/README.md": "`buttonStyle`" })).toEqual(
      failedWith("packages/ui/README.md:1: unknown name buttonStyle"),
    )
  })

  it.each([
    "README.md",
    "docs/guide.md",
    "apps/web/page.mdx",
    "pnpm-lock.yaml",
  ])("fails a name found only in %s", (file) => {
    expect(
      runCheck({
        [file]: `${ROOT_README}\nmadeUpName\n`,
        "packages/ui/README.md": "`madeUpName`",
      }),
    ).toEqual(failedWith("packages/ui/README.md:1: unknown name madeUpName"))
  })

  it("passes names a README's own code block declares, but not elsewhere", () => {
    const declarations = [
      "Uses `requestLog`.",
      "",
      "```ts",
      "const requestLog = 1",
      "const { childLog, level: logLevel } = {}",
      "function sendReminder(firstArg: number) {}",
      "type ReminderResult = string",
      "```",
      "",
    ].join("\n")
    expect(
      runCheck({
        "packages/env/README.md": declarations,
        "packages/ui/README.md": "`requestLog`",
      }),
    ).toEqual(failedWith("packages/ui/README.md:1: unknown name requestLog"))
  })

  it("fails a name a code block only imports or uses", () => {
    expect(
      runCheck({
        "packages/ui/README.md":
          '```ts\nimport { madeUpName } from "@repo/ui"\nconst result = otherName\n```\n',
      }),
    ).toEqual(
      failedWith(
        "packages/ui/README.md:2: unknown name madeUpName",
        "packages/ui/README.md:3: unknown name otherName",
      ),
    )
  })

  it("passes allowlisted names", () => {
    expect(
      runCheck({
        "scripts/check-readmes/allowlist.json": '{ "noConsole": "A rule." }',
        "packages/ui/README.md": "`noConsole`",
      }),
    ).toEqual(PASSED)
  })

  it("doesn't count the check's own files as source", () => {
    expect(
      runCheck({
        "scripts/check-readmes/index.test.mjs": "madeUpName",
        "packages/ui/README.md": "`madeUpName`",
      }),
    ).toEqual(failedWith("packages/ui/README.md:1: unknown name madeUpName"))
  })
})

describe("the root README's structure tree", () => {
  it("fails when a workspace package has no entry", () => {
    expect(
      runCheck({
        "packages/emails/package.json": '{ "name": "@repo/emails" }',
        "apps/ui/package.json": '{ "name": "ui-app" }',
      }),
    ).toEqual(
      failedWith(
        "README.md:3: structure tree has no entry for ui-app (apps/ui)",
        "README.md:3: structure tree has no entry for @repo/emails (packages/emails)",
      ),
    )
  })
  it.each([
    ["two spaces", "  "],
    ["six spaces", "      "],
  ])("reads entries indented by %s", (_, indent) => {
    const tree = [
      "```",
      "fixture/",
      "└── packages/",
      `${indent}├── env/`,
      `${indent}└── ui/`,
      "```",
    ].join("\n")
    expect(runCheck({ "README.md": tree })).toEqual(PASSED)
  })
})
