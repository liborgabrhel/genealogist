---
name: release-pr
description: Cut a release — open the `dev → main` PR with the release template, say what ships and what happens to the database, merge it with a merge commit on the user's explicit yes, then merge the back-merge. Use when `dev` is to be released, or when a back-merge after a release or a hotfix is still open.
argument-hint: <theme>
allowed-tools: Bash(gh pr list:*), Bash(gh pr view:*), Bash(gh pr checks:*), Bash(git fetch:*), Bash(git log:*), Bash(git diff:*), Bash(git ls-remote:*), Bash(git ls-tree:*), Bash(git show:*)
---

# Release PR

## The theme

`$ARGUMENTS`

## Open PRs, with their bases

!`gh pr list --state open --json number,title,baseRefName,headRefName --template '{{range .}}{{.number}}  {{.headRefName}} → {{.baseRefName}}  {{.title}}{{"\n"}}{{end}}'`

## Task

Cutting a release means opening a `dev → main` PR. `main` is what has been released, so this PR is
the moment that changes. [docs/\_branching-model.md](../../../docs/_branching-model.md) is the full
model; this is the checklist.

**Session view.** In the Claude desktop app, set this session's transcript view to `normal`
(`mcp__ccd_view__set_transcript_view`): the work here is many tool calls, and the user reads the
result. Then rename the session (`self`, `mcp__ccd_session_mgmt__set_session_title`) to
`Release <YYYY-MM-DD>`. Both tools may be deferred: load them through ToolSearch. Where they do not
exist (the CLI, a cloud session), skip this.

### 1. Look before opening

`git fetch origin --prune`, then:

- **What ships**: `git log --oneline --no-merges origin/main..origin/dev`. Nothing there means
  nothing to release: say so and stop. (Without `--no-merges` the last back-merge is always listed.)
- **An open back-merge** (`main → dev` in the list above), or commits in
  `git log --oneline origin/dev..origin/main`: the last release or a hotfix is not finished. Finish
  it first (step 4).
- **An open release PR**: carry on with it instead of opening another.

No theme given → take it from what ships and say which you chose.

### 2. Open the PR

Copy `.github/PULL_REQUEST_TEMPLATE/release.md` to a file in the scratchpad, fill it in as below, and
open the pull request with it:

```bash
gh pr create --base main --head dev --title "release: $(date +%F) — <theme>" \
  --body-file <body-file> --assignee @me
```

Not `--template`: `gh` refuses it outside an interactive terminal, and beside `--body-file`. The body
says:

- **What ships** — one bullet per shipped PR with its `#ref`; group related ones.
- **Database migration** — the new ones are
  `git diff --name-only --diff-filter=A origin/main...origin/dev -- 'db/migrations/*/up.sql'`. For
  each, what it does. A migration runs when the app starts, on the file that also holds the photos
  and documents: say that the file has to be copied first (`README.md` § Database). None → say none.
- **Rollback** — without a migration, running the previous version is enough. With one, the previous
  version may not work on the changed database: write `npm run db:rollback -- --to <id>_<name>` with
  the first of the release's migrations by id, run from the released version, and what goes with it,
  read from each `down.sql`: the tables and columns it drops and the rows it loses, in the words of
  what people wrote there. Two cases need more:
  - a migration that drops or rewrites data its `down.sql` cannot bring back: the way back is the
    copy of the file, and what was written since is lost;
  - an id that sorts before the newest migration on `main`
    (`git ls-tree --name-only origin/main db/migrations/ | tail -1`): `--to` would take that one
    too, so name the release's migrations one by one.

### 3. Merge it

`gh pr checks` has to be green: `--admin` skips red checks as readily as the missing approval. Then
ask with `AskUserQuestion`. A release needs the user's explicit words; a question or a soft
"probably fine" is not one.

```bash
gh pr merge <n> --merge --admin
```

**A merge commit, never a squash**: a squash would permanently diverge the two branches. No
`--delete-branch`: the head is `dev`.

### 4. Merge the back-merge

`sync-dev.yml` opens `chore: back-merge main into dev` after every push to `main`, a hotfix's too.
When its run only warned that `BACKMERGE_TOKEN` is not set, open it yourself:

```bash
gh pr create --base dev --head main --title "chore: back-merge main into dev" \
  --body "Back-merge to keep \`dev\` in sync with \`main\`."
```

Once its checks are green, merge it the same way (`--merge --admin`, no `--delete-branch`: the head
is `main`). The yes to the release covers it when nothing but the release came with it; after a
hotfix, or with a conflict, ask. Then confirm that both branches still exist
(`git ls-remote --heads origin main dev`) and that `dev` is not behind `main`.

**The release is not done while the back-merge is open.**

### 5. Report

What was released (PR, merge commit), the back-merge, and what is left for the user: the copy of the
database file before the new version starts, when a migration ships. Close with what is open, as a
short numbered list.