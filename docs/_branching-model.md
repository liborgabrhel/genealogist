# Branching model

`dev` is where work comes together and `main` is what has been released, so merging a feature and
releasing it are two decisions.

- `dev` is the **default branch**: feature, fix and Dependabot pull requests target it by themselves.
- `main` is the **release branch**. It changes only by a release or a hotfix.

## Flow

```mermaid
flowchart LR
  F["Feature branch<br/>one per issue"] -->|squash PR| D[dev]
  D -->|"release PR dev → main<br/>merge commit"| M[main]
  H["Hotfix branch"] -->|squash PR| M
  M -->|"back-merge<br/>merge commit"| D
```

- **Feature / fix**: branch off `dev`, pull request back into `dev`. A change too large for one diff
  runs as a chain of [stacked PRs](#stacked-prs).
- **Release**: pull request `dev → main`.
- **Hotfix**: branch off `main`, pull request into `main`, then a back-merge into `dev`.

A branch is `feat/<issue-number>-<kebab-slug>`, `fix/…` for a bug. A small change without an issue
takes a name without a number (`docs/readme-backup`). Commits are Conventional Commits with one
concise subject line, in English. A pushed commit is never rewritten, except as § Stacked PRs says.

## Merge methods

| Pull request             | Method           | Command                                            |
| ------------------------ | ---------------- | -------------------------------------------------- |
| feature / fix → `dev`    | squash           | `gh pr merge <n> --squash --delete-branch --admin` |
| hotfix → `main`          | squash           | `gh pr merge <n> --squash --delete-branch --admin` |
| release `dev → main`     | **merge commit** | `gh pr merge <n> --merge --admin`                  |
| back-merge `main → dev`  | **merge commit** | `gh pr merge <n> --merge --admin`                  |

Squashing a release or a back-merge would rewrite the commits and permanently diverge the two
branches. Their head is `dev` or `main` itself, so they never take `--delete-branch`.

A squash lands the title of the pull request as the commit subject (the commit's own when there is
only one), so both are Conventional Commits; `pr-title.yml` checks the title and allows `release:`
into `main`.

**Every merge passes `--admin`, on the owner's yes.** Both branches are protected: they change only
through a pull request with one approval, and cannot be deleted or force-pushed. An author cannot
approve their own pull request, so an admin lands it through the bypass, which works on a pull
request only. **The bypass skips the checks too**, so merge only once they are green. A pull request
by anyone else waits for the owner's approval.

**Checks**: `app.yml` runs the gates (`AGENTS.md` § For the workflow skills) on every pull request
into `dev` and `main`, one job each: `app-typecheck`, `app-lint`, `app-format`, `app-test`,
`app-test-browser` and `app-doctor`. The ruleset requires them and `pr-title`.

## Stacked PRs

One issue too large for a single reviewable diff becomes an ordered chain: each PR targets the
branch below it, so every diff shows only its own work. The bottom PR targets `dev`.

**A stacked PR has no CI**, because the workflows run only on pull requests into `dev` and `main`.
Until a child is retargeted and pushed, run the gates on its branch and say so in the PR.

**Deleting a branch that is the base of an open PR closes that PR**, and a closed PR whose base no
longer exists cannot be reopened. The repository deletes a merged branch by itself, so retarget every
child **before** the parent lands:

```bash
gh pr edit <child> --base dev                  # retarget while the old base still exists
gh pr merge <parent> --squash --delete-branch --admin
git fetch origin --prune
git log --oneline origin/dev..<child-branch>   # <child-base>: the parent's newest commit listed
git log --oneline <child-base>..<child-branch> # check: the child's own commits only
git rebase --onto origin/dev <child-base> <child-branch>
git push --force-with-lease origin <child-branch>
```

`--onto` is the load-bearing part. The parent's commits are one squashed commit on `dev` now, but
the child still carries them as its own ancestors; a plain rebase replays them against a `dev` that
already has their content. `<child-base>` is the last commit of the parent that the child contains:
everything after it is the child's own work, and that is all that should move. Read it from the
child, never from the parent's tip: a parent rebased or amended after the child started has new
commits, while the child still carries the old ones. When the branches are gone,
`gh pr view <parent> --json commits --jq '.commits[].messageHeadline'` says which subjects are the
parent's.

When the check still lists a commit of the parent, the child merged a rewritten parent in and carries
both versions, so no base is right: cherry-pick the child's own commits, without the merges, onto
`origin/dev` instead of the rebase.

The force-push is the one exception to append-only history, so it is asked for, not assumed.

## Release

1. Copy `.github/PULL_REQUEST_TEMPLATE/release.md` and fill in what ships, the database migrations and
   the rollback.
2. Open the pull request with it:

   ```bash
   gh pr create --base main --head dev --title "release: $(date +%F) — <theme>" \
     --body-file <body-file> --assignee @me
   ```

3. Merge it with a **merge commit**, then merge the [back-merge](#back-merge).

`/release-pr` does this with you.

`gh pr create --template release.md` does the same for a person in a terminal. An agent has none, and
`gh` then refuses `--template`, alone and beside `--body-file` alike.

## Hotfix

1. Branch off `main` (`fix/123-…`).
2. Copy `.github/PULL_REQUEST_TEMPLATE/hotfix.md`, fill it in and open the pull request with it:

   ```bash
   gh pr create --base main --title "fix: …" --body-file <body-file> --assignee @me
   ```

3. Squash it into `main`, close its issue by hand (`Closes #<n>` works only into `dev`, the default
   branch), then merge the [back-merge](#back-merge), which carries the fix into `dev`.

## Back-merge

After every merge into `main`, `dev` is behind it by that merge. `sync-dev.yml` runs on the push and
opens one pull request `main → dev`; merging it stays a decision.

The workflow needs the secret `BACKMERGE_TOKEN`, a fine-grained token for this repository with
**Contents: read** and **Pull requests: read and write**. The default `GITHUB_TOKEN` would not do,
because a pull request it opens starts no checks. Without the secret the workflow only warns, and the
pull request is opened by hand:

```bash
gh pr create --base dev --head main --title "chore: back-merge main into dev" \
  --body "Back-merge to keep \`dev\` in sync with \`main\`."
```
