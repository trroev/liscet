#!/usr/bin/env node
import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { posix } from "node:path"
import ts from "typescript"

const ROOT_README = "README.md"
const OWN_DIRECTORY = "scripts/check-readmes/"
const ALLOWLIST_PATH = `${OWN_DIRECTORY}allowlist.json`
const VENDORED_SKILLS = ".claude/skills/"
const NOT_SOURCE = /(?:\.mdx?|(?:^|\/)pnpm-lock\.yaml)$/iu
const README = /(?:^|\/)readme\.md$/iu
const FENCE =
  /^[ \t>]*(?:(?:[-*+]|\d+[.)])[ \t]+)*(?<fence>`{3,}|~{3,})(?<info>[^`\n]*)\n(?<body>[\s\S]*?)(?:^[ \t>]*\k<fence>[`~]*[ \t]*$|(?![\s\S]))/gmu
const INLINE_CODE =
  /(?<!`)(?<ticks>`+)(?!`)(?:(?!\n[ \t]*\n)[\s\S])*?(?<!`)\k<ticks>(?!`)/gu
const INLINE_LINK =
  /\]\(\s*(?:<(?<angled>[^>\n]*)>|(?<bare>(?:[^()\s]|\([^()\s]*\))+))/gu
const REFERENCE_LINK = /^ {0,3}\[(?!\^)[^\]\n]+\]:\s*<?(?<bare>[^\s>]+)/gmu
const EXTERNAL_LINK = /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/iu
const LINK_SUFFIX = /[?#].*$/u
const TRAILING_SLASH = /\/$/u
const NOT_NEWLINE = /[^\n]/gu
const IMPORT_PATH =
  /(?<![\w/])@repo\/(?:[\w-]|\{[\w-]+(?:,[\w-]+)+\})+(?:\/(?:[\w.*-]|<[\w-]+>|\{[\w.*/<>-]+(?:,[\w.*/<>-]+)+\})+)*/gu
const BRACE_LIST = /\{(?<members>[^}]+)\}/u
const PACKAGE_NAME = /^@repo\/[\w-]+/u
const TRAILING_DOTS = /\.+$/u
const PLACEHOLDER = /<[\w-]+>|\*+/gu
const WORD = /[\w$]+/gu
const CASED_NAME =
  /(?<![\w$])(?:[a-z][a-z\d]*[A-Z]|[A-Z][a-z\d]+[A-Z]|[A-Z]{2,}[a-z]{2})[\w$]*/gu
const SCRIPT_LANGUAGE = /^\s*(?:[cm]?[jt]s|[jt]sx|javascript|typescript)\b/iu
const JSX_LANGUAGE = /^\s*[jt]sx\b/iu
const TREE_ENTRY = /^(?<indent>[│\s]*)[├└]── (?<name>\S+)/u

const listTrackedFiles = () =>
  execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
    .split("\0")
    .filter((file) => file && existsSync(file))

const withParentDirectories = (files) => {
  const paths = new Set(files)
  for (const file of files) {
    let directory = posix.dirname(file)
    while (!paths.has(directory)) {
      paths.add(directory)
      directory = posix.dirname(directory)
    }
  }
  return paths
}

const blank = (text) => text.replace(NOT_NEWLINE, " ")

const parseReadme = (file) => {
  const text = readFileSync(file, "utf8")
  const fences = [...text.matchAll(FENCE)]
  const withoutFences = text.replace(FENCE, blank)
  const inlineCode = [...withoutFences.matchAll(INLINE_CODE)]
  return {
    file,
    text,
    fences,
    code: [...fences, ...inlineCode],
    prose: withoutFences.replace(INLINE_CODE, blank),
  }
}

const problemAt = ({ readme, index, message }) => ({
  file: readme.file,
  line: readme.text.slice(0, index).split("\n").length,
  message,
})

const decodePath = (path) => {
  try {
    return decodeURIComponent(path)
  } catch {
    return path
  }
}

const resolveLink = ({ readme, target }) => {
  const path = decodePath(target.replace(LINK_SUFFIX, ""))
  const base = path.startsWith("/") ? "." : posix.dirname(readme.file)
  return posix.join(base, path).replace(TRAILING_SLASH, "")
}

const findBrokenLinks = ({ readme, paths }) =>
  [
    ...readme.prose.matchAll(INLINE_LINK),
    ...readme.prose.matchAll(REFERENCE_LINK),
  ]
    .map(({ index, groups }) => ({
      index,
      target: groups.angled ?? groups.bare,
    }))
    .filter(
      ({ target }) =>
        !(
          EXTERNAL_LINK.test(target) ||
          paths.has(resolveLink({ readme, target }))
        ),
    )
    .map(({ index, target }) =>
      problemAt({ readme, index, message: `broken link ${target}` }),
    )

const readPackages = (files) =>
  files
    .filter((file) => file.endsWith("/package.json"))
    .map((file) => ({
      directory: posix.dirname(file),
      ...JSON.parse(readFileSync(file, "utf8")),
    }))

const toPattern = (glob) =>
  new RegExp(`^${glob.split("*").map(RegExp.escape).join("[^/]+")}$`, "u")

const wildcardMatch = ({ key, subpath }) => {
  const [prefix, suffix] = key.split("*")
  if (
    suffix === undefined ||
    subpath.length < key.length ||
    !subpath.startsWith(prefix) ||
    !subpath.endsWith(suffix)
  ) {
    return null
  }
  return subpath.slice(prefix.length, subpath.length - suffix.length)
}

const listTargets = (entry) => {
  if (typeof entry === "string") {
    return [entry]
  }
  return Object.values(entry ?? {}).flatMap(listTargets)
}

const findTargetGroups = ({ exports, subpath }) => {
  const exact = Object.keys(exports).filter((key) =>
    toPattern(subpath).test(key),
  )
  if (exact.length > 0) {
    return exact.map((key) => listTargets(exports[key]))
  }
  const [longest] = Object.keys(exports)
    .map((key) => ({ key, match: wildcardMatch({ key, subpath }) }))
    .filter(({ match }) => match !== null)
    .sort(
      (a, b) =>
        b.key.indexOf("*") - a.key.indexOf("*") || b.key.length - a.key.length,
    )
  if (longest === undefined) {
    return []
  }
  return [
    listTargets(exports[longest.key]).map((target) =>
      target.replaceAll("*", () => longest.match),
    ),
  ]
}

const expandBraces = (specifier) => {
  const list = specifier.match(BRACE_LIST)
  if (list === null) {
    return [specifier]
  }
  return list.groups.members
    .split(",")
    .flatMap((member) =>
      expandBraces(specifier.replace(BRACE_LIST, () => member)),
    )
}

const isResolvable = ({ specifier, packages, files }) => {
  const [name] = specifier.match(PACKAGE_NAME)
  const subpath = specifier.slice(name.length)
  const workspacePackage = packages.find((candidate) => candidate.name === name)
  if (workspacePackage === undefined || subpath === "") {
    return workspacePackage !== undefined
  }
  const { directory, exports = {} } = workspacePackage
  const hasFile = (target) => {
    const pattern = toPattern(posix.join(directory, target))
    return files.some((file) => pattern.test(file))
  }
  return findTargetGroups({
    exports,
    subpath: `.${subpath.replace(PLACEHOLDER, "*")}`,
  }).some((targets) => targets.length > 0 && targets.every(hasFile))
}

const findUnresolvableImports = ({ readme, packages, files }) =>
  [...readme.text.matchAll(IMPORT_PATH)]
    .flatMap(({ 0: text, index }) =>
      expandBraces(text.replace(TRAILING_DOTS, "")).map((specifier) => ({
        index,
        specifier,
      })),
    )
    .filter(({ specifier }) => !isResolvable({ specifier, packages, files }))
    .map(({ index, specifier }) =>
      problemAt({
        readme,
        index,
        message: `unresolvable import ${specifier}`,
      }),
    )

const isDeclaration = (node) =>
  ts.isVariableDeclaration(node) ||
  ts.isBindingElement(node) ||
  ts.isParameter(node) ||
  ts.isFunctionDeclaration(node) ||
  ts.isClassDeclaration(node) ||
  ts.isInterfaceDeclaration(node) ||
  ts.isTypeAliasDeclaration(node) ||
  ts.isTypeParameterDeclaration(node) ||
  ts.isEnumDeclaration(node)

const listDeclaredNames = ({ groups: { info, body } }) => {
  if (!SCRIPT_LANGUAGE.test(info)) {
    return []
  }
  const names = []
  const visit = (node) => {
    if (isDeclaration(node) && node.name && ts.isIdentifier(node.name)) {
      names.push(node.name.text)
    }
    ts.forEachChild(node, visit)
  }
  visit(
    ts.createSourceFile(
      "readme",
      body,
      ts.ScriptTarget.Latest,
      false,
      JSX_LANGUAGE.test(info) ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    ),
  )
  return names
}

const findUnknownNames = ({ readme, knownNames }) => {
  const declaredNames = new Set(readme.fences.flatMap(listDeclaredNames))
  return readme.code.flatMap((code) =>
    [...code[0].matchAll(CASED_NAME)]
      .filter(([name]) => !(knownNames.has(name) || declaredNames.has(name)))
      .map(({ 0: name, index }) =>
        problemAt({
          readme,
          index: code.index + index,
          message: `unknown name ${name}`,
        }),
      ),
  )
}

const readKnownNames = (files) => {
  const allowlist = existsSync(ALLOWLIST_PATH)
    ? JSON.parse(readFileSync(ALLOWLIST_PATH, "utf8"))
    : {}
  const names = new Set(Object.keys(allowlist))
  for (const file of files) {
    if (!(NOT_SOURCE.test(file) || file.startsWith(OWN_DIRECTORY))) {
      for (const [word] of `${file}\n${readFileSync(file, "utf8")}`.matchAll(
        WORD,
      )) {
        names.add(word)
      }
    }
  }
  return names
}

const listTreePaths = (tree) => {
  const ancestors = []
  return tree.split("\n").flatMap((line) => {
    const entry = line.match(TREE_ENTRY)?.groups
    if (entry === undefined) {
      return []
    }
    const indent = entry.indent.length
    while (ancestors.length > 0 && ancestors.at(-1).indent >= indent) {
      ancestors.pop()
    }
    ancestors.push({ indent, name: entry.name.replace(TRAILING_SLASH, "") })
    return [ancestors.map(({ name }) => name).join("/")]
  })
}

const findMissingTreeEntries = ({ readme, packages }) => {
  const tree = readme.fences.find(
    ({ groups }) => listTreePaths(groups.body).length > 0,
  )
  const entries = new Set(listTreePaths(tree?.groups.body ?? ""))
  return packages
    .filter(({ directory }) => !entries.has(directory))
    .map(({ name, directory }) =>
      problemAt({
        readme,
        index: tree?.index ?? 0,
        message: `structure tree has no entry for ${name} (${directory})`,
      }),
    )
}

const main = () => {
  const trackedFiles = listTrackedFiles()
  const paths = withParentDirectories(trackedFiles)
  const files = trackedFiles.filter((file) => !file.startsWith(VENDORED_SKILLS))
  const packages = readPackages(files)
  const knownNames = readKnownNames(files)
  const problems = files
    .filter((file) => README.test(file))
    .map(parseReadme)
    .flatMap((readme) =>
      [
        ...findBrokenLinks({ readme, paths }),
        ...findUnresolvableImports({ readme, packages, files }),
        ...findUnknownNames({ readme, knownNames }),
        ...(readme.file === ROOT_README
          ? findMissingTreeEntries({ readme, packages })
          : []),
      ].sort((a, b) => a.line - b.line),
    )
  if (problems.length > 0) {
    const lines = problems.map(
      ({ file, line, message }) => `  ${file}:${line}: ${message}`,
    )
    process.stderr.write(
      `READMEs must only name things that exist, and the root README must list every package. An example or third-party name goes in ${ALLOWLIST_PATH} with its reason:\n${lines.join("\n")}\n`,
    )
    process.exit(1)
  }
}

main()
