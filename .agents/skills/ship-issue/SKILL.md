---
name: ship-issue
description: Close out the implementation on this branch — review + auto-fix, open the PR, have the fixes read again, then ask and land it. Use when the implementation on a feature branch is finished and needs a review pass, a pull request, and merging.
argument-hint: [issue-number]
allowed-tools: Bash(gh issue view:*), Bash(gh issue list:*), Bash(gh pr view:*), Bash(gh pr list:*), Bash(gh pr checks:*), Bash(git rev-parse:*), Bash(git branch:*), Bash(git status:*), Bash(git diff:*), Bash(git log:*)
---

## Requested issue number

`$ARGUMENTS`

## Current branch

!`git rev-parse --abbrev-ref HEAD`

## Working tree

!`git status --short`

## Diff vs dev

!`git diff --stat origin/dev...HEAD`

## Commits vs dev

!`git log --oneline origin/dev..HEAD`

## Existing PR for this branch, if any

!`gh pr view --json number,title,baseRefName,headRefName,url,body,state,mergeable,isDraft 2>/dev/null || echo "(no PR yet)"`

## Open PRs, with their bases

!`gh pr list --state open --json number,title,baseRefName,headRefName --template '{{range .}}{{.number}}  {{.headRefName}} → {{.baseRefName}}  {{.title}}{{"\n"}}{{end}}'`

## Issue (only if a number was given above)

!`gh issue view $ARGUMENTS 2>/dev/null || echo "(no issue-number argument — derive it from the branch name above)"`

## Open issues (fallback list)

!`gh issue list --limit 20 --json number,title,labels --template '{{range .}}{{.number}}  [{{range .labels}}{{.name}} {{end}}]  {{.title}}{{"\n"}}{{end}}'`

## Task

**Session view.** In the Claude desktop app, set this session's transcript view to `normal`
(`mcp__ccd_view__set_transcript_view`): the work here is many tool calls, and the user reads the
result. Once the issue number is known, rename the session (`self`,
`mcp__ccd_session_mgmt__set_session_title`) to `#<number> <the issue's title in a few words>`. Both
tools may be deferred: load them through ToolSearch. Where they do not exist (the CLI, a cloud
session), skip this.

You are the **close-out stage** of the issue pipeline: `/discover-idea` → `/review-idea` →
`/plan-issue` → `/implement-issue` → **`/ship-issue`** → `/next-issue`.

Review → auto-fix → PR → second reading → green gates → ask → merge. The review is
`review-implementation`'s, and the branch and merge rules are
[docs/\_branching-model.md](../../../docs/_branching-model.md) — where this skill and that document
disagree, the document wins. **Two human gates** exist — respect them.

### Phase 0 — Preflight

1. **Resolve the issue**: the argument, else the branch name (`feat/247-…` → `247`), else
   `Closes #<n>` in the existing PR body, else show the "Open issues" list and ask. Do not guess.
   Fetch it with `gh issue view <number> --comments`. Then list the open issues that name it,
   `gh issue list --state open --search "<number> in:body" --limit 100`, and from each hit's
   sentences that name `#<number>` take what it asks of this issue: those requirements are
   acceptance criteria too, unless the plan moved one elsewhere with a reason.
2. **Read `AGENTS.md`** § For the workflow skills.
3. **Guard the branch.** On `dev` or `main`, stop. Note uncommitted changes; Phase B commits them. A
   PR an earlier session opened is picked up where it stands: carry on from the phase it has
   reached.

### Phase A — Review the implementation (pre-PR)

Run the review exactly as [review-implementation](../review-implementation/SKILL.md) describes: the
design extracted here in the main session, then the diff read by the `implementation-reviewer` agent
in a fresh context, given the issue number, the base (`origin/dev`, or the parent branch when stacked) and
the design file, on the model and the effort that skill picks for the diff. The brief also lists the
requirements Phase 0 took from the issues that name this one, each with its issue, for the agent to
check as acceptance criteria. Not the `code-review:code-review` plugin (it needs a PR and adds an
attribution footer); the built-in `/code-review` is user-triggered. Check each finding against the
code before acting on it. One ranked report, most-severe first.

### Gate 1 — Apply fixes (auto-apply, decide the risky ones)

- **Low-risk / mechanical** — conventions, trivial refactors, a document that only has to follow
  what the issue settled, correctness fixes with one clear resolution: **apply them yourself**, no
  questions.
- **Risky / ambiguous** — several viable approaches, a behavioural change, a migration: **decide**
  per [decide-and-inform](../../rules/decide-and-inform/RULE.md) (a second opinion first), apply it,
  and say what you chose and what you turned down.
- **Always asked**, never decided: a sign-in or a way to reach the app from outside, and anything
  that would edit an applied migration.

List what you applied, what you decided and what waits on the user. After all edits run the app's
**Gates**; every one must pass.

**Unsettled Czech opens no PR.** When the branch adds or changes a Czech string, look for its threads
with `ask_list` and `kind: "genealogist-copy"`. It shows the open ones; the closed ones need a `query`,
the screen's ID or a word of the topic:

- a closed one: the words in the code are the ones its resolution holds;
- an open one of this issue: finish it and close it (`/ask-copy`, steps 5 and 6);
- none: take the strings through `/ask-copy` now.

Only the user may let the PR open without it, also when the room cannot be reached. The PR then lists
the strings the copywriter has not seen.

### Phase B — Commit & open the PR

Drive the `commit-push-pr` skill (`commit-commands:commit-push-pr`) with the repository's rules:

- **Conventional Commits** for every commit, review fix-ups included (never "Address review…"), with
  the app's **Commit scopes**. No AI-attribution / `Co-Authored-By` lines, none in the PR body
  either.
- Target **`dev`** — or, for a branch stacked on an unmerged feature branch, that branch
  ([docs/\_branching-model.md](../../../docs/_branching-model.md) § Stacked PRs).
- **The PR title is a Conventional Commit subject** (`feat(articles): …`). The repository squashes
  with `COMMIT_OR_PR_TITLE`: a single-commit PR lands its commit subject on `dev`, a multi-commit PR
  its **title**, so both are written as one.
- Title and body **in English**, from `.github/pull_request_template.md` (`release.md` and
  `hotfix.md` are for the other directions): tick only the boxes that are true and delete the ones
  that do not apply. A sub-issue's PR closes that sub-issue alone and names the parent without a
  closing keyword, the last one too.
- `--assignee @me`, the user, and `--label` the issue's labels, in the same command. Never
  `@`-mention them or refer to them in the third person: comments post under their account.

Once the PR exists:

**Retire the plan**: `rm ~/.claude/plans/plan-issue-<number>-*.md` and name the file. No match means
the branch was built without `/plan-issue`, or from its parent's plan, which the other sub-issues
still need — move on silently.

### Phase C — The second reading

The review of record is the independent one, by the `implementation-reviewer` agent: Phase A on the
whole diff, and here on what came after it. When commits followed the Phase A report, send them back
to the same agent (`SendMessage`, or a new one with the same brief): do its findings still
reproduce, and did a fix break anything. Fix what holds, and repeat until a pass finds nothing worth
fixing; only then go to Phase D.

A comment somebody left on the PR is answered in its thread, naming the fixing commit, and resolved;
a pattern it flags is fixed everywhere in the diff.

`/code-review <PR#>` and `/code-review ultra <PR#>` are user-triggered and billed: offer them when
the change warrants a second opinion, never launch them.

### Phase D — Ready to merge

1. **CI green** — `gh pr checks` on the branch's last commit. Red stops here: say what failed. **"No
   checks reported"** is normal for a stacked PR, whose base is a feature branch: the workflows run
   only on PRs into `dev` and `main`, so run the app's **Gates** locally there and say so in the PR.
   On a PR into `dev` or `main` the same silence is an alarm: look before going further.
2. **Report**: PR URL, gates, what the second reading found, acceptance criteria status, anything
   left open. Name the **direction** (feature/fix → `dev`, hotfix → `main`, or onto its parent when
   stacked) and whether anything in "Open PRs, with their bases" is stacked on this branch.
3. **If the issue has design questions in the index** — `questions/_index.json` entries in the
   design canvas that this issue implements — recommend `/ask-design tidy`. Do not run it; it
   deletes files from the canvas.

### 🛑 Gate 2 — Ask, then merge

Merging is the user's call, and it is **a question, not the end of the road**. Ask with
`AskUserQuestion`: merge now, hold, or hold for a stated reason. A sentence in a hand-back is not a
gate; the question is, and it is the only brake between here and a landed PR — `gh pr merge` may
raise no permission prompt of its own, and `--admin` passes over a missing approval and red checks
alike. Ask even when everything is green: **green is not the same as wanted**, and a PR can be green
and deliberately unmerged, waiting on a design answer.

### Phase E — The merge

Only after a yes. If the answer was to hold, say what it waits on in a sentence the next session can
act on without re-reading this one.

1. **Refuse** if the PR is a draft, not `OPEN`, or `mergeable` says it conflicts. Say which, and
   stop.
2. **Retarget children before landing anything.** In "Open PRs, with their bases", re-read live with
   `gh pr list` at this moment, find every PR whose base is this PR's head branch. Deleting a branch
   that is the base of an open PR closes that PR, and a closed PR whose base is gone cannot be
   reopened. So follow [docs/\_branching-model.md](../../../docs/_branching-model.md) § Stacked PRs
   exactly, with the user: retarget each child to `dev`, merge the parent,
   then `git rebase --onto origin/dev <child-base> <child>` and push the child with
   `--force-with-lease` — the one force-push of the flow, asked for first. Read the recipe out of
   the document rather than from memory: `<child-base>` is read from the child and load-bearing, and getting it wrong
   replays commits that are already on `dev`.
3. **Merge by direction** ([docs/\_branching-model.md](../../../docs/_branching-model.md) § Merge
   methods):

   | direction               | command                                                          |
   | ----------------------- | ---------------------------------------------------------------- |
   | feature / fix → `dev`   | `gh pr merge <n> --squash --delete-branch --admin`               |
   | hotfix → `main`         | `gh pr merge <n> --squash --delete-branch --admin`               |
   | release `dev → main`    | `gh pr merge <n> --merge --admin` — never delete (`/release-pr`) |
   | back-merge `main → dev` | `gh pr merge <n> --merge --admin` — never delete (`/release-pr`) |

   `--admin` is required, because the ruleset wants one approval and an author cannot approve their
   own PR. It also skips the checks, so merge only a PR Phase D found green.

   **One exception, a judgement call rather than a loophole:** a long-lived branch whose individual
   commits are each worth keeping may land with a merge commit instead of a squash. Name it and let
   the user decide; never take it silently.

   Before a squash, make sure the subject that will land — the PR title, or the single commit's
   subject — is a Conventional Commit (`gh pr edit <n> --title`); after the merge it is history.

4. **Land it**: confirm the merge and that `Closes #<n>` closed the issue (`dev` is the default
   branch, so it fires there; a PR into `main` closes nothing by itself, so close it by hand after a
   hotfix, whose back-merge is still to be merged: `/release-pr`, step 4). Then
   `git switch <base> && git pull --ff-only`, and remove the local head branch if it survived. In a
   worktree skip both: the base is checked out in the main one, and `/next-issue` says what to do.
5. **Report** the PR as it landed, the method and why, any stacked child and where it stands, the
   issue's state, and where the working tree stands.

End by naming **`/next-issue`** — aftermath, handoff, and a clean context window for the next issue
— as **one item on a short numbered list** of what is left, most important first: a finding parked
in the PR body, a stacked child still to retarget, a design answer the merge has just unblocked. One
or two lines each, and offer the top one as a question answerable in a word.