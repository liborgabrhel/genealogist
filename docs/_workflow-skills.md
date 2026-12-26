# Workflow skills

The skills in `.agents/skills/` carry an idea from the moment somebody says it out loud to the
moment its PR is merged and the context window is thrown away. Each one's own `SKILL.md` is the
authority on what it does; this is the map above them. What they need to know about the app (gates,
documents, design canvas, rules) is in [AGENTS.md](../AGENTS.md) § For the workflow skills.

| Skill              | Takes                               | Ends with                                                                       |
| ------------------ | ----------------------------------- | ------------------------------------------------------------------------------- |
| `/discover-idea`   | an area: a screen, a flow           | three to five evidenced candidates                                              |
| `/review-idea`     | one proposal, in words              | a verdict: write the issue, ask design first, change the plan, or drop it       |
| `/plan-issue`      | issue number                        | an approved plan in `~/.claude/plans/`, not a line of code                      |
| `/implement-issue` | issue number                        | commits on a feature branch, gates green, stopping before the PR                |
| `/ship-issue`      | issue number                        | a merged PR, after a question you answer                                        |
| `/next-issue`      | next issue number                   | a handoff, and a clean context window                                           |
| `/run-issues`      | an epic's number, or several issues | a session started for each issue you agreed to                                  |
| `/ask-design`      | the subject, or `check` / `tidy`    | a question answered and drawn in the design canvas, or an answer read back      |
| `/ask-copy`        | a screen, a string, or `check`      | wording settled with the copywriter, and where it goes                          |
| `/log-work`        | what was settled, in a sentence     | an entry in the [work log](work-log/README.md)                                  |
| `/release-pr`      | the release's theme                 | `dev` released into `main`, after a question you answer, and the back-merge     |

Type `/name` and the argument, or say what you want: each skill's `description` is written to be
matched.

## Filing an issue

The agent answers three questions first, in this order, then files and reports what it filed, what
it added to an open issue and what it left out, one line each.

1. **Does an open issue carry it already?** Read the open issues by their bodies, not only their
   titles. Work the same PR would touch anyway goes into that issue as a comment, and the title is
   rewritten when it widens what the issue is about.
2. **Is it the size of one PR?** An issue is one change a reviewer reads in one sitting. Too big
   when it ships in parts that each work alone: split it. Too small when it needs no plan of its
   own: it goes into the nearest open issue, or is made when a change next touches that file. **A
   bug no open issue carries is filed however small it is.**
3. **What is it?** Every issue carries one label: `bug` when the app does something other than it
   should, `enhancement` when it does not yet do something, `documentation` for the documents and
   the agent setup. A bug goes before the rest, and age breaks a tie.

The title is a plain sentence that names the problem, never a Conventional Commit.

## Splitting an issue

**Work that ships in more than one PR gets a sub-issue for each**, so a PR closes exactly what it
did. Each part merges on its own and leaves `dev` working. A part somebody can use or see is better
than a layer of code. One PR with several commits is not split, and neither is a part that could not
be merged without the next one.

**The parent** keeps what is true of the whole: the problem, the design and the plan. It is not
built itself and is closed after the last part. **Each sub-issue** stands on its own: a title that
names its own problem, its own acceptance criteria (every criterion of the parent is in one part),
_Not in scope_ for what the others carry, and _Waits on_ the part that has to be merged first.

File the parts in the order they are built:

```sh
url=$(gh issue create --label <label> --title "…" --body-file <file>)
n=${url##*/}
gh api -X POST repos/{owner}/{repo}/issues/<parent>/sub_issues \
  -F sub_issue_id="$(gh api repos/{owner}/{repo}/issues/$n --jq .id)" --jq .number
```

`sub_issue_id` is the issue's `id`, not its number.

## Where each one stops

- `/discover-idea` **weighs nothing**, because the pass that invents an idea is its worst judge.
- `/review-idea` **opens no issue**; its most valuable outcome is a well-argued no.
- `/plan-issue` **writes no code**, and `/implement-issue` **opens no PR**.
- `/ship-issue` **asks before merging, then merges.** Green is not the same as wanted.
- `/release-pr` **asks before merging too**, and is not done while the back-merge is open.
- `/run-issues` **starts nothing you did not name**, and nothing while a limit below is broken.

Each stage ends with what is still open, as a short numbered list in the order it should be done.

`/next-issue` puts each thing where the one who needs it will look: how a part of the app works into its
rule, what another issue has to hold into a comment there, what only you can do (another browser, a
screen reader, a copy of the database) into `.remember/by-hand.md`, and what is open into the handoff,
`.remember/remember.md`. A new session is shown the first 2 kB of the handoff, so it stays under 20 lines.
Both files are yours alone, outside Git.

## Czech goes through the copywriter

Every Czech string of the interface that is added or changed goes through `/ask-copy` **before it is
implemented**, and three stages see to it:

- `/ask-design` ends an answer with the strings it drew that are due for the copywriter. The settled
  words go back into the drawing, and the code takes them from there.
- `/plan-issue` finds the strings nobody settled and makes `/ask-copy` the first step of the plan.
- `/ship-issue` opens no PR while one is unsettled, unless you say so.

Each thread waits for you twice: you let its invitation into your clipboard, and you say when you have
pasted it into a new ChatGPT chat.

## Several issues at once

Issues that do not wait on each other can run side by side: a top session starts a session for
each, in its own worktree. `/run-issues` is that top session and holds to these limits.

- **The top session only directs.** It picks the issues, compares the files they will touch, starts
  the sessions and keeps the order of the merges. It reads no code and repeats no check.
- **A session carries its whole issue**, from `/plan-issue` to the aftermath of `/next-issue`. The
  plan and the merge are still approved by you, in that session.
- **Three at a time at most.** The plans and the merges all wait for you.
- **One after another inside an epic.** Its issues usually change the same files, so the next one
  starts once the previous one is on `dev`. When it cannot wait, it is stacked
  ([\_branching-model.md](_branching-model.md) § Stacked PRs), and no more than two unmerged branches
  stand on each other.
- **One session at a time changes what everything stands on**: migrations, `app/data/tables.ts`, the
  router, shared components and the agent setup. The others wait for its merge, then rebase.

Each session runs the fake app on a port of its own (`PORT=… pnpm app:fake`). One that needs the dev
server gives it a port and a database of its own (`PORT=…`, `DATABASE_PATH=…`). That server takes the two
ports after its own too, so the numbers are at least three apart.

## Where they live

The skills are tracked in `.agents/skills/`. Claude Code looks in `.claude/skills/`, which is
ignored by Git. `pnpm claude:link` joins the two with one symlink per skill, and copies the `remix`
skill from the installed Remix CLI. `pnpm install` runs it at its end; run it by hand after adding,
renaming or removing a skill. It leaves a real directory of that name alone, so an experiment of your
own can sit there uncommitted.

The rules in `.agents/rules/` are not skills. The same command links each one that lists its files under
`paths:` into `.claude/rules/`, and Claude Code loads it once it reads or edits one of those files.
`AGENTS.md` names every rule and the moment it applies, for the rules about a situation, for a plan made
before a file is open and for other tools.
