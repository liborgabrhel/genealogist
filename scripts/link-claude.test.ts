import { execFileSync } from "node:child_process"
import {
  cpSync,
  existsSync,
  globSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

const ROOT = fileURLToPath(new URL("..", import.meta.url))

/** The globs a rule lists under `paths:`, or none. */
function readPaths(rule: string): string[] {
  const file = readFileSync(join(ROOT, rule), "utf8")
  const [, frontmatter = ""] = file.split(/^---$/m)
  if (!/^paths:/m.test(frontmatter)) return []

  const [, list = ""] = frontmatter.split(/^paths:$/m)
  const paths = [...list.matchAll(/^ {2}- "(.+)"$/gm)].map((match) => match[1])
  assert.ok(paths.length > 0, `${rule}: write paths: as a list of quoted globs`)
  return paths
}

/**
 * A glob for each name in braces, so that one of them cannot go stale behind the others. Braces at
 * the end are file extensions, and a part of the app need not have a file of each.
 */
function expandBraces(glob: string): string[] {
  const braces = /\{([^{}]+)\}(?!$)/.exec(glob)
  if (braces?.[1] === undefined) return [glob]
  return braces[1]
    .split(",")
    .flatMap((name) => expandBraces(glob.replace(braces[0], name)))
}

describe("the paths of the rules", () => {
  const rules = globSync(".agents/rules/*/RULE.md", { cwd: ROOT })

  it("each match a file, so that a rename does not leave a rule behind", () => {
    assert.ok(rules.length > 0)
    for (const rule of rules) {
      for (const path of readPaths(rule).flatMap(expandBraces)) {
        const [match] = globSync(path, {
          cwd: ROOT,
          exclude: ["node_modules/**", "tmp/**"],
        })
        assert.ok(match, `${rule}: ${path} matches nothing`)
      }
    }
  })
})

describe("link-claude.sh", () => {
  let root: string

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "link-claude-"))
    mkdirSync(join(root, "scripts"))
    cpSync(
      join(ROOT, "scripts/link-claude.sh"),
      join(root, "scripts/link-claude.sh")
    )
  })

  afterEach(() => rmSync(root, { force: true, recursive: true }))

  function writeRule(name: string, frontmatter: string): void {
    const folder = join(root, ".agents/rules", name)
    mkdirSync(folder, { recursive: true })
    writeFileSync(join(folder, "RULE.md"), `---\n${frontmatter}\n---\n`)
  }

  function writeSkill(name: string): void {
    const folder = join(root, ".agents/skills", name)
    mkdirSync(folder, { recursive: true })
    writeFileSync(join(folder, "SKILL.md"), `---\nname: ${name}\n---\n`)
  }

  function link(): string {
    return execFileSync("sh", [join(root, "scripts/link-claude.sh")], {
      encoding: "utf8",
      /* pnpm starts the tests with a NODE_PATH that finds `remix` from any folder, and the script
         would copy its skill into this one. */
      env: { ...process.env, NODE_PATH: "" },
      stdio: "pipe",
    })
  }

  /** The links in a folder of `.claude/`, each with its target. */
  function readLinks(folder: "rules" | "skills"): Record<string, string> {
    const directory = join(root, ".claude", folder)
    const links = readdirSync(directory).filter((name) =>
      lstatSync(join(directory, name)).isSymbolicLink()
    )
    return Object.fromEntries(
      links.map((name) => [name, readlinkSync(join(directory, name))])
    )
  }

  it("links the skills and the rules that name their files, once", () => {
    writeSkill("send-invoice")
    writeRule("invoices", 'paths:\n  - "**/*.ts"')
    writeRule("meetings", "description: paths: in a sentence")

    link()

    assert.deepEqual(readLinks("skills"), {
      "send-invoice": "../../.agents/skills/send-invoice",
    })
    assert.deepEqual(readLinks("rules"), {
      invoices: "../../.agents/rules/invoices",
    })
    assert.equal(link(), "")
  })

  it("removes the link of what is gone and of a rule that names no files any more", () => {
    writeSkill("send-invoice")
    writeRule("invoices", 'paths:\n  - "**/*.ts"')
    writeRule("prices", 'paths:\n  - "**/*.ts"')
    link()

    writeRule("invoices", "name: invoices")
    rmSync(join(root, ".agents/rules/prices"), { recursive: true })
    rmSync(join(root, ".agents/skills/send-invoice"), { recursive: true })
    link()

    assert.deepEqual(readLinks("rules"), {})
    assert.deepEqual(readLinks("skills"), {})
  })

  it("leaves a real folder and a link of somebody else alone", () => {
    writeRule("invoices", 'paths:\n  - "**/*.ts"')
    mkdirSync(join(root, ".claude/rules/invoices"), { recursive: true })
    symlinkSync("../../elsewhere", join(root, ".claude/rules/mine"))

    link()

    assert.deepEqual(readLinks("rules"), { mine: "../../elsewhere" })
    assert.ok(existsSync(join(root, ".claude/rules/invoices")))
  })
})