import { spawnSync } from "node:child_process"
import { existsSync } from "node:fs"
import { join } from "node:path"

/** What other databases have run: a migration on either branch. */
const SHARED_BRANCHES = ["origin/dev", "origin/main"]

/** The output of a Git command, or undefined where it fails, as for a branch nobody fetched. */
function readGit(repository: string, ...parameters: string[]) {
  const { status, stdout } = spawnSync("git", parameters, {
    cwd: repository,
    encoding: "utf8",
  })
  return status === 0 ? stdout.trim() : undefined
}

/** Every `up.sql` at a revision, with the id of its content. */
function listMigrations(repository: string, revision: string) {
  const list =
    readGit(repository, "ls-tree", "-r", revision, "db/migrations/") ?? ""
  return new Map(
    [...list.matchAll(/^\d+ blob (\w+)\t(.+\/up\.sql)$/gm)].map(
      ([, id, file]) => [file!, id!]
    )
  )
}

/** Whether there is a branch to compare with. A shallow clone may have none. */
export function hasSharedBranch(repository: string): boolean {
  return SHARED_BRANCHES.some(
    (branch) =>
      readGit(repository, "rev-parse", "--verify", "--quiet", branch) !==
      undefined
  )
}

/**
 * The migrations of the working tree that differ from the same ones on `dev` or `main`, or are gone.
 * A database that has run one refuses a changed history. One that is only on its own branch may still
 * change, and so may any `down.sql`, of which the journal keeps no checksum.
 */
export function findChangedMigrations(repository: string): string[] {
  const changed = SHARED_BRANCHES.flatMap((branch) => {
    const base = readGit(repository, "merge-base", "HEAD", branch)
    const known = base ? listMigrations(repository, base) : new Map()

    return [...listMigrations(repository, branch)]
      .filter(([file, id]) =>
        existsSync(join(repository, file))
          ? readGit(repository, "hash-object", file) !== id
          : /* One the branch has not merged yet is missing too, and that is fine. */
            known.has(file)
      )
      .map(([file]) => file)
  })
  return [...new Set(changed)]
}