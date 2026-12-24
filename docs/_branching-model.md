# Branching model

`main` is the only long-lived branch. Work goes on a branch off it and lands through a pull request,
squashed.

- **Branch**: `feat/<issue-number>-<kebab-slug>`, `fix/…` for a bug. A small change without an issue
  takes a name without a number (`docs/readme-backup`).
- **Commit and PR title**: Conventional Commits, one concise subject line, English. A PR with one
  commit lands that commit's subject on `main`, one with more lands its title.
- **Merge**: `gh pr merge <n> --squash --delete-branch --admin`, on the owner's yes, once the checks
  are green. `main` takes changes only through a pull request with one approval (the
  `branch-protection` ruleset), and an author cannot approve their own, so an admin lands it through
  the ruleset's bypass, which works on a pull request only. **`--admin` skips checks that are not
  green too**, so look at them first. A pull request by anyone else waits for the owner's approval.
- **Checks**: `.github/workflows/app.yml` runs the gates (`AGENTS.md` § For the workflow skills), one
  job each (`app-typecheck`, `app-lint`, `app-format`, `app-test`, `app-doctor`), and
  `pr-title.yml` checks that the title is a Conventional Commit.
- **History is append-only.** A pushed commit is never rewritten, except as § Stacked PRs says.

## Stacked PRs

One issue too large for a single reviewable diff becomes an ordered chain: each PR targets the
branch below it, so every diff shows only its own work. The bottom PR targets `main`.

**A stacked PR has no CI**, because the workflows run only on pull requests into `main`. Until a child
is retargeted and pushed, run the gates on its branch and say so in the PR.

**Deleting a branch that is the base of an open PR closes that PR**, and a closed PR whose base no
longer exists cannot be reopened. The repository deletes a merged branch by itself, so retarget every
child **before** the parent lands:

```bash
git rev-parse origin/<parent-branch>          # note <parent-tip> while the branch exists
gh pr edit <child> --base main                # retarget while the old base still exists
gh pr merge <parent> --squash --delete-branch --admin
git fetch origin --prune
git rebase --onto origin/main <parent-tip> <child-branch>
git push --force-with-lease origin <child-branch>
```

`--onto` is the load-bearing part. The parent's commits are one squashed commit on `main` now, but
the child still carries them as its own ancestors; a plain rebase replays them against a `main` that
already has their content. `<parent-tip>` is the parent branch's last commit: everything after it is
the child's own work, and that is all that should move.

The force-push is the one exception to append-only history, so it is asked for, not assumed.
