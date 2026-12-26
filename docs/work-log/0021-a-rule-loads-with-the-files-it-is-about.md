# 0021. A rule loads with the files it is about, and how a part of the app works is such a rule

- Date: 2026-12-26

## Context

`AGENTS.md` is read in every session. In three days it grew from 6.8 to 18.6 kB, because nearly every
change added how its part of the app works, and two thirds of it were about parts most sessions never
touch. The rules had the opposite trouble: an agent had to find the one it needed in a list and open it
by itself.

## Outcome

`AGENTS.md` holds what every session needs. How a part of the app works is a rule named `app-*` in
`.agents/rules/`, beside the rules for writing code. A rule lists its files under `paths:`, and Claude
Code loads it once it reads or edits one of them. `.claude/rules/` holds only symlinks, written by
`pnpm claude:link`, which `pnpm install` runs. A rule about a situation has no `paths:` and is not linked.

## What follows

- A change adds what is new to the rule of its part, not to `AGENTS.md`.
- A search or a list of files loads nothing, so a plan reads the rule by its path. `AGENTS.md` names them
  all for that, and for tools that do not read `.claude/`.
- The links are not in Git. A worktree has its own once `pnpm install` has run there.
- `scripts/link-claude.test.ts` fails when a path of a rule matches no file, so a rename cannot leave a
  rule that never loads.
- One screen can load several rules at once. When that costs more than it helps, narrow their paths.

## Turned down

- **Moving the rules into `.claude/rules/`**: they are for every agent, not for one tool's folder.
- **Tracking the links in Git**: every new rule would need its link committed beside it, and the skills
  are not tracked that way either.
- **A topic document in `docs/` for each part**: nothing would load it, and it would have to be found first.
