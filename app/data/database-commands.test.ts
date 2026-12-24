import { execFile } from "node:child_process"
import { cp, mkdtemp, rm, symlink, writeFile } from "node:fs/promises"
import { existsSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"

import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

const ROOT = fileURLToPath(new URL("../..", import.meta.url))

describe("the db commands", () => {
  let project: string

  // A project of its own, so no command here can reach the database of this one.
  beforeEach(async () => {
    project = await mkdtemp(join(tmpdir(), "genealogist-"))
    for (const path of [
      "package.json",
      "pnpm-workspace.yaml",
      "remix.json",
      "db/migrations",
    ]) {
      await cp(join(ROOT, path), join(project, path), { recursive: true })
    }
    await symlink(join(ROOT, "node_modules"), join(project, "node_modules"))
    await writeFile(join(project, ".env"), "DATABASE_PATH=./named.sqlite\n")
  })

  afterEach(() => rm(project, { force: true, recursive: true }))

  it("open the database .env names, like the app", async () => {
    const { DATABASE_PATH: _, ...environment } = process.env
    await promisify(execFile)("pnpm", ["db:migrate"], {
      cwd: project,
      env: environment,
    })

    assert.ok(existsSync(join(project, "named.sqlite")))
    assert.ok(!existsSync(join(project, "db/genealogist.sqlite")))
  })
})