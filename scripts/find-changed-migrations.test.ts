import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

import * as assert from "remix/assert"
import { afterEach, beforeEach, describe, it } from "remix/test"

import {
  findChangedMigrations,
  hasSharedBranch,
} from "./find-changed-migrations.ts"

const ROOT = fileURLToPath(new URL("..", import.meta.url))

describe("the migrations that dev or main has", () => {
  it("are as they are there", () => {
    assert.ok(
      hasSharedBranch(ROOT) || !process.env.CI,
      "CI has to fetch dev, or this checks nothing"
    )
    const changed = findChangedMigrations(ROOT)
    assert.deepEqual(
      changed,
      [],
      `${changed.join(", ")}: put it back and write a new migration, or rebase a stacked branch whose parent has landed`
    )
  })
})

describe("findChangedMigrations", () => {
  const FIRST = "db/migrations/20260101000000_first/up.sql"
  const SECOND = "db/migrations/20260102000000_second/up.sql"
  let repository: string

  function git(...parameters: string[]): void {
    execFileSync("git", parameters, { cwd: repository, stdio: "pipe" })
  }

  function write(file: string, content: string): void {
    mkdirSync(dirname(join(repository, file)), { recursive: true })
    writeFileSync(join(repository, file), content)
  }

  function commit(): void {
    git("add", "--all")
    git("commit", "--quiet", "--message=test")
  }

  beforeEach(() => {
    repository = mkdtempSync(join(tmpdir(), "find-changed-migrations-"))
    git("init", "--quiet")
    // A CI runner has no identity of its own, and a commit asks for one.
    git("config", "user.name", "Test")
    git("config", "user.email", "test@genealogist.test")
    git("config", "commit.gpgsign", "false")
    write(FIRST, "CREATE TABLE first (id TEXT) STRICT;")
    write(FIRST.replace("up.sql", "down.sql"), "DROP TABLE first;")
    commit()
    git("update-ref", "refs/remotes/origin/dev", "HEAD")
  })

  afterEach(() => rmSync(repository, { force: true, recursive: true }))

  it("finds one that was edited, committed or not", () => {
    write(FIRST, "CREATE TABLE changed (id TEXT) STRICT;")
    assert.deepEqual(findChangedMigrations(repository), [FIRST])

    commit()
    assert.deepEqual(findChangedMigrations(repository), [FIRST])
  })

  it("finds one that was deleted or renamed", () => {
    git("mv", dirname(FIRST), "db/migrations/20260101000000_renamed")

    assert.deepEqual(findChangedMigrations(repository), [FIRST])
  })

  it("finds one that only main has", () => {
    git("update-ref", "refs/remotes/origin/main", "HEAD")
    git("update-ref", "-d", "refs/remotes/origin/dev")
    write(FIRST, "CREATE TABLE changed (id TEXT) STRICT;")

    assert.deepEqual(findChangedMigrations(repository), [FIRST])
  })

  it("lets one that is new on the branch change, and any down.sql", () => {
    write(SECOND, "CREATE TABLE second (id TEXT) STRICT;")
    commit()
    write(SECOND, "CREATE TABLE second (id TEXT, name TEXT) STRICT;")
    write(FIRST.replace("up.sql", "down.sql"), "DROP TABLE IF EXISTS first;")

    assert.deepEqual(findChangedMigrations(repository), [])
  })

  it("lets a branch be behind dev, and not change what it merges from there", () => {
    git("switch", "--quiet", "--create", "feature")
    git("switch", "--quiet", "--detach")
    write(SECOND, "CREATE TABLE second (id TEXT) STRICT;")
    commit()
    git("update-ref", "refs/remotes/origin/dev", "HEAD")
    git("switch", "--quiet", "feature")
    assert.deepEqual(findChangedMigrations(repository), [])

    git("merge", "--quiet", "origin/dev")
    assert.deepEqual(findChangedMigrations(repository), [])

    write(SECOND, "CREATE TABLE changed (id TEXT) STRICT;")
    assert.deepEqual(findChangedMigrations(repository), [SECOND])
  })

  it("finds nothing where neither branch is known", () => {
    git("update-ref", "-d", "refs/remotes/origin/dev")
    write(FIRST, "CREATE TABLE changed (id TEXT) STRICT;")

    assert.equal(hasSharedBranch(repository), false)
    assert.deepEqual(findChangedMigrations(repository), [])
  })
})