---
name: next-issue
description: After the PR is merged — land the aftermath, bank what survives the issue, and hand off to a fresh context window with the open work first (design answers, the area's leftovers), a new issue only when nothing is open. Use once a PR is merged and the work moves on.
argument-hint: [next-issue-number]
allowed-tools: Bash(gh issue view:*), Bash(gh issue list:*), Bash(gh pr view:*), Bash(gh pr list:*), Bash(git rev-parse:*), Bash(git branch:*), Bash(git status:*), Bash(git log:*), Bash(git show:*), Bash(git fetch:*), Bash(ls:*)
---

## Requested next issue number

`$ARGUMENTS`

## Current branch

!`git rev-parse --abbrev-ref HEAD`

## Working tree

!`git status --short`

## PR for this branch

!`gh pr view --json number,title,state,mergedAt,headRefName,baseRefName,url,body 2>/dev/null || echo "(no PR for this branch)"`

## Open PRs (a stacked child would be based on this branch)

!`gh pr list --state open --json number,title,headRefName,baseRefName,url`

## Local branches

!`git branch -vv`

## Recent commits on dev

!`git log --oneline origin/dev -8`

## Leftover plan files

!`ls -t ~/.claude/plans/ 2>/dev/null | grep '^plan-issue-' | head -10 | grep . || echo "(none)"`

## Open issues

!`gh issue list --limit 60 --json number,title,labels --template '{{range .}}{{.number}}  [{{range .labels}}{{.name}} {{end}}]  {{.title}}{{"\n"}}{{end}}'`

## Task

**Session** (`AGENTS.md` § For the workflow skills): the title
`#<number> <the issue's title in a few words>`, once the merged issue's number is known.

You are the **turnover stage** of the issue pipeline: `/discover-idea` → `/review-idea` →
`/plan-issue` → `/implement-issue` → `/ship-issue` → **`/next-issue`**.

The working rule behind the pipeline is **one issue per context window.** A window that carried an
issue from plan to merge is full of detail that now lives in git, the PR and the issue. So: finish
the aftermath, write down only what outlives the issue, and hand over to a clean window.

### Phase 0 — Preflight

1. **Confirm the merge happened.** `MERGED` → continue. `OPEN` → stop; the close-out is
   `/ship-issue` and the merge is the user's. `CLOSED` unmerged → ask what happened; an abandoned
   branch is cleaned up differently. No PR for this branch (already on `dev`) → take the number from
   the squash subject or the argument and `gh pr view <n>`. Do not guess.
2. **Resolve the issue just shipped** — `Closes #<n>` in the PR body, else the branch name, else
   ask. `$ARGUMENTS` is the _next_ one. Read `AGENTS.md` § For the workflow skills.
3. **Read the subject the squash landed** on `dev`. If it is not a Conventional Commit, the PR title
   (or the single commit) was a sentence — **say so plainly and do not rewrite it**; it is pushed
   history.

### Phase 1 — Land the aftermath

Report what each step did or why it was a no-op.

1. **Stacked children first.** An open PR based on the merged branch is retargeted and rebased as
   [docs/\_branching-model.md](../../../docs/_branching-model.md) § Stacked PRs says — deleting the
   base of an open PR closes it for good. With the user, step by step.
2. **Back to `dev`**: `git switch dev`, `git fetch origin --prune`, `git pull --ff-only`.
   Uncommitted changes after a merge → stop and show them: a fix never committed or a stray, and
   both need a human look. **In a worktree** `dev` is checked out in the main checkout and the
   switch fails: `git fetch origin --prune && git switch --detach origin/dev` instead.
3. **Delete the landed branch** locally. A squash leaves its commits outside `dev`, so `git branch -d`
   refuses it as a rule: use `-D` once the PR is `MERGED` and `git rev-parse <branch>` equals its
   `headRefOid` (`gh pr view <n> --json headRefOid`). A different commit is work that never landed:
   stop and show it. Several
   `[gone]` branches → `commit-commands:clean_gone`.
4. **Confirm the issue closed.** If not, close it with a comment naming the PR. Tick the
   acceptance-criteria checkboxes the merge verified.
5. **Close the parent when its last child lands.** `gh issue view <n> --json parent`, then the
   parent's `subIssues`; tick the child in the parent's text when it lists its issues. While any is
   open, name the next one. When all are closed:
   - an issue split by its plan ([docs/\_workflow-skills.md](../../../docs/_workflow-skills.md) §
     Splitting an issue) is done: tick the acceptance criteria its parts met and close it with a
     comment naming their PRs. A criterion no part met keeps it open, and you say which. Once it is
     closed, look at its own parent the same way;
   - for an epic, **offer** to close it with a comment on what it covered — the decision is the
     user's.
6. **Retire the plan file** if `/ship-issue` did not: `rm ~/.claude/plans/plan-issue-<n>-*.md`, and
   name it. A split issue's plan goes with the parent, once the last part has landed. No match →
   move on silently.
7. **Name the leftovers** this issue created outside git, which a fresh window would not know about:
   test rows in a local database, a database file made for a check, a running container. Clean up
   only unambiguous test debris; **ask before touching a database that may hold real records**.
8. **Offer the design pairs this issue was waiting on.** Read `questions/_index.json` in the design
   canvas (**Design project**) and list the entries this issue implemented. Recommend
   `/ask-design tidy` by name; do not run it — it deletes files from the canvas.
9. **Check the written design survived the merge.** Read the squash's diff (`git show --stat <sha>`)
   against the app's **Written design**. A change to behaviour it describes that left it untouched
   is a follow-up for the gate below — a `docs:` PR, or `/review-idea` when it is not clear whether
   the document or the code is the one that is wrong. `dev` is never edited directly. Say so in a
   line when they held.

### Phase 2 — Bank what outlives the issue

Not a summary of the work, which git and the PR hold. Each thing goes where the one who needs it will
look:

- **What the next change should know** — a design answer, a token, a convention settled mid-issue —
  belongs in the rule of its part (`app-*`) or in `docs/work-log/`. When it did not make it into the PR,
  it is a follow-up for the gate below, or `/log-work`.
- **What another open issue has to hold** is a comment on that issue.
- **What only the user can do** — look in another browser, listen with a screen reader, copy the
  database before a migration — goes into `.remember/by-hand.md` in the main checkout: one item each,
  with the issue's number and what to look at. An item leaves the list when the user says it is done.
- **What is still open** goes into the handoff: a design question awaiting an answer (its agent never
  finished: `/ask-design check <code>` spawns it again), a branch left unmerged on purpose, the leftovers
  from 1.7, that design pairs wait for `/ask-design tidy`.

**The handoff** is `.remember/remember.md` in the main checkout, from a worktree too (the directory above
`git rev-parse --path-format=absolute --git-common-dir`). The `remember:remember` skill **replaces it
whole**, and another session may have written there, so in this order:

1. **Read the one that is there, all of it.** An item that belongs in a place above moves there now, and
   one that still holds goes into the new note. Leave out what git already says, such as the issues that
   have landed.
2. **Write the new one with `remember:remember`**, within its limits: under 20 lines, the state first, then
   at most three next steps. A new session is shown only its first 2 kB, so whatever stands lower is not
   read. A fourth open item becomes a comment on its issue or goes through the gate below.
3. **Check the path it prints.** One inside a worktree is lost with the worktree: merge that note into the
   main checkout's file the same way and delete the copy.

The Write tool refuses paths outside a worktree, so write `by-hand.md` from the shell there.
`.remember/` is gitignored and never touches the main checkout's branch.

### Gate — Follow-ups are weighed, then filed or folded

If the issue surfaced work worth doing later, **decide each item yourself** on the three questions
of [docs/\_workflow-skills.md](../../../docs/_workflow-skills.md) § Filing an issue: an open issue
that carries it gets a comment; a change too small for a plan waits for the next change to that
file; only what is left becomes a new issue — opened with its label (`bug`, `enhancement` or
`documentation`), titled as a plain sentence, never a Conventional Commit. Do not ask the user which
to file: you hold the context. Ask only when an item turns on something only they know, with your
recommendation first. Report one line per item: filed as #n, added to #n, or left out and why.

The backlog grows faster than it drains when every finding becomes an issue, so the default for a
small one is the open issue beside it, not a new number.

### Phase 3 — The next step is the open work

Use `$ARGUMENTS` if given. Otherwise the next step comes from **what is still open**, in this order,
and a new issue is recommended only when the first three are empty:

1. **Open loops of what just shipped:** a design answer that is back and unchecked (look at
   `questions/` in the canvas, step 1.8), a design question with no answer
   (`/ask-design check <code>`), a reply owed, a deviation the PR left for design.
2. **Leftovers of the same area:** the unbuilt screens of the drawings this issue worked from, and
   follow-ups the PR or this window named, filed or not. With no issue yet, the step is
   `/discover-idea` on that area, or a no-issue PR for something small.
3. **The next item in the focus area** the user set, or the next unfinished item of a list given
   earlier in the session.
4. **Only then a new issue**, bugs first, then by age, blockers still holding. Show the reason for
   each candidate in a sentence — unblocked, adjacent to what just shipped, or blocking something
   else. Check each candidate's blocker rather than assuming it: a hand step, a decision that is the
   user's, a merged PR waiting on a manual check. Say that 1–3 are empty.

Starting something new while 1–3 are open leaves work half done. Say plainly when the open work
waits on someone else (a branch held on purpose), and what can be done meanwhile. **The pick is the
user's**; do not read a new issue's body into this window.

### Phase 4 — Hand over to a clean window

`/clear` is the user's to type. End with a short report and the lines to paste for the first open
step: `/clear` and its command (`/ask-design check <code>`, `/discover-idea <area>`,
`/plan-issue <n>`, …).

The report: what landed (PR, issue, commit on `dev`), what Phase 1 cleaned up, what was banked, what
the follow-up gate filed or folded, and **what is still open** (`AGENTS.md` § For the workflow skills),
in the Phase 3 order. Keep it to a screen — its job is to make `/clear` safe to press.