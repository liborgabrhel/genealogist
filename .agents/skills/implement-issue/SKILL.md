---
name: implement-issue
description: Implement the approved plan for a GitHub issue on a feature branch — autonomous edits, typecheck + tests, Conventional Commits (stops before the PR). Use when a plan for an issue is approved and the code has to be written, or when work resumes on a feature branch that already has one.
argument-hint: [issue-number]
allowed-tools: Bash(gh issue view:*), Bash(gh issue list:*), Bash(gh issue edit:*), Bash(gh pr view:*), Bash(git rev-parse:*), Bash(git branch:*), Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(ls:*), Bash(node --version)
---

## Requested issue number

`$ARGUMENTS`

## Current branch

!`git rev-parse --abbrev-ref HEAD`

## Working tree

!`git status --short`

## Node version (26.6 or newer is required)

!`node --version`

## Plan files from /plan-issue (newest first)

!`ls -t ~/.claude/plans/ 2>/dev/null | grep '^plan-issue-' | head -10 | grep . || echo "(none — /plan-issue has not been run)"`

## Issue (only if a number was given above)

!`gh issue view $ARGUMENTS 2>/dev/null || echo "(no issue-number argument — derive it from the branch name above)"`

## Issue comments

!`gh issue view $ARGUMENTS --comments 2>/dev/null || true`

## Open issues (fallback list)

!`gh issue list --limit 20 --json number,title,labels --template '{{range .}}{{.number}}  [{{range .labels}}{{.name}} {{end}}]  {{.title}}{{"\n"}}{{end}}'`

## Task

**Session view.** In the Claude desktop app, set this session's transcript view to `normal`
(`mcp__ccd_view__set_transcript_view`): the work here is many tool calls, and the user reads the
result. Once the issue number is known, rename the session (`self`,
`mcp__ccd_session_mgmt__set_session_title`) to `#<number> <the issue's title in a few words>`. Both
tools may be deferred: load them through ToolSearch. Where they do not exist (the CLI, a cloud
session), skip this.

You are the **implementation stage** of the issue pipeline: `/discover-idea` → `/review-idea` →
`/plan-issue` → **`/implement-issue`** → `/ship-issue` → `/next-issue`.

Execute the approved plan autonomously: branch → edits → gates → Conventional Commits. Stop before
pushing and before the PR — that is `/ship-issue`.

### Phase 0 — Preflight

1. **Resolve the issue**: "Requested issue number" if non-empty; else the branch name (`feat/247-…`
   → `247`) and `gh issue view <number> --comments`; else `Closes #<n>` in `gh pr view --json body`;
   else show the "Open issues" list and ask. Do not guess.

2. **Read `AGENTS.md`** § For the workflow skills. Every step below that depends on the app names
   the item it uses.

3. **Check the runtime.** "Node version" must be **26.6 or newer**; on an older one the app fails in
   ways that read as broken code. Read the app's **Traps** for what else breaks the tooling before
   the code does. Fix the runtime before believing any failure.

4. **Load the plan** `~/.claude/plans/plan-issue-<number>-*.md`. A sub-issue may share its parent's:
   when it has none of its own, read `gh issue view <number> --json parent` and look for the
   parent's number. Build only the part the plan's **Split** gives this issue, and read the rest to
   fit it. An issue whose plan was split is not built itself: name its first open sub-issue and ask.
   If no plan exists, say so and ask whether to run `/plan-issue <number>` first or implement from
   the issue body — do not silently invent a plan.

   **Check the plan against the issues that name this one**, since one may have been filed or edited
   after the plan: `gh issue list --state open --search "<number> in:body" --limit 100`, and read
   each hit's sentences that name `#<number>`. A requirement the plan neither carries in its
   acceptance criteria nor moves elsewhere with a reason is a gap: say so and ask whether to fold it
   in before the first edit, rather than finding it in review.

5. **Get on the right branch.**
   - On `dev` or `main`: `git fetch origin --prune`, then create `feat/<number>-<kebab-slug>` from
     `origin/dev` (`fix/…` for bugfixes, per
     [docs/\_branching-model.md](../../../docs/_branching-model.md)).
   - On the app's own `claude/…` branch, which a session in a worktree starts on: the same, from
     `origin/dev`, or from the parent branch when the brief says the issue is stacked. A commit that
     neither of them has (`git log --oneline HEAD --not origin/dev <parent>`): stop and ask.
   - On a feature branch carrying this issue number: continue on it.
   - On a feature branch for a **different** issue: stop and ask. Branching off that unmerged branch
     (a stacked PR, [docs/\_branching-model.md](../../../docs/_branching-model.md) § Stacked PRs) is
     possible, but it is the user's call.

   Once on the branch, **assign the issue to the user**:
   `gh issue edit <number> --add-assignee @me`, which keeps anyone already assigned.

6. **Load what governs the files you'll touch** before the first edit: the app's **Rules** (its rule
   files, its guidance skills, the `modern-web-guidance` search for HTML, CSS and client-side
   JavaScript) and its **Traps**.

### Phase 1 — Implement

Work through the plan's steps **end to end without asking between steps**. Report progress, don't
narrate every edit; track the steps with the task tools when there are more than a handful. Reuse
what the plan names; keep the diff to its scope — no drive-by refactors.

**The documents change with the code.** Make the edits the plan's _The written design_ names to the
app's **Written design**, in the words of what is true once the branch lands, never as history. If
the code turns out to change something the plan said it would not — a rule, a limit, a table, a
route — the documents follow the code here, and the deviation is named in the Finish report. A
work-log entry the plan calls for is written in this branch too (`/log-work`).

When the plan left a fork open, a discovery invalidates its approach, or a schema, migration or
public-contract change turns up that the plan didn't anticipate, **decide** per
[decide-and-inform](../../rules/decide-and-inform/RULE.md) and name the decision in the Finish
report — except for what is listed below, which is always asked.

**Stop and ask only for:**

- a sign-in or a way to reach the app from outside that the plan did not settle;
- **an applied migration that looks like it wants editing — a hard stop.** Editing one is never the
  answer (the runner refuses a database whose history changed); a new migration is, decided like any
  other fork above;
- a destructive or irreversible operation, above all on a database that holds real records;
- credentials, or anything outward-facing.

### Phase 2 — Verify

1. **The app's Gates** — every one must pass. Fix and re-run until green; report failures with their
   output, never paper over them. A gate that checks formatting can fail on a Markdown file written
   this turn, not on the code — the app's **Traps** say when and how to format it.
2. **See it**, if the change is user-visible, as the app's **Seeing a change** says (the dev server
   on a database of its own), and confirm the behaviour the issue asked for. **Be honest about
   reach:** what you could not drive is handed to the user as a named check, never reported as
   passed.
3. **Re-read the acceptance criteria** — the plan's explicit list plus anything the issue's prose
   asked for — and check each against the actual diff, the documents included. Name anything unmet;
   do not claim work that isn't done.

### Phase 3 — Commit

Commit locally in logical chunks. **Do not push and do not open a PR.**

- **Conventional Commits**, one concise subject line, English, with the app's **Commit scopes**.
  Write the first subject as the line you would want in `git log` — a single-commit squash lands it
  on `dev` as it is, and `/ship-issue` starts the PR title from it.
- No AI-attribution / `Co-Authored-By` lines. No references to gitignored notes.
- Append-only history — never force-push or reset already-pushed commits.

### Finish

Report: branch, what was implemented, the status of each gate, acceptance criteria met vs.
outstanding, the documents changed, every decision taken under decide-and-inform with what it turned
down, and any deviation from the plan (and why). Name every check handed to the user.

Then **close with what is open, in the order it should be done** — `/ship-issue <number>` is **one
item on that list, not the list.** A criterion left unmet because it waits on the user (a fact only
they have, an outward step), a follow-up the diff made obvious, a document or a design drawing the
change left stale — a short numbered list, most important first, one or two lines each, and offer
the top one as a question answerable in a word. Three or four items is a list; ten is a backlog, and
the backlog is `gh issue list`.