# AGENTS.md

Guidance for agents working in this repository: Genealogist, a private family-tree application. It
is a Remix 3 app on Node.js with an SQLite database. [README.md](README.md) has the commands, the
configuration and the layout of the folders.

## Code editing

Change existing files with the Edit tool, so every change reaches the user as a reviewable diff in
the IDE; use Write only for new files.

## How the app is put together

- **One server, no build.** `server.ts` runs the TypeScript sources through `remix/node-tsx`, and
  `hmr.ts` wraps it for development. `createGenealogist(environment)` in `app/genealogist.server.ts`
  opens the database, applies the migrations and returns `fetch`; the tests start the same app on a
  database in memory (`app/test-app.server.ts`), and so does the fake app (`app/fake/`), which nothing
  outside that folder and `scripts/fake-app.ts` imports. A new table or a new state of a screen gets its
  made-up data there in the same change.
- **A request** goes `app/routes.ts` → `app/router.ts` (middleware) → a controller in
  `app/actions/`, which renders a page or redirects.
- **The browser loads only what sits in `app/**/public/`** and `app/routes.ts`. A `.server.` file is
  refused. A component an island draws lives in `app/ui/public/`, one only the server draws in
  `app/ui/`.
- **Forms work without a script.** An island (`clientEntry`) is added only for what HTML cannot do.
- **Data**: `app/data/tables.ts` describes the tables, `app/data/*.server.ts` hold the queries.

How each part works is in a rule of its own, `.agents/rules/<name>/RULE.md`. Read it before planning or
making a change there:

- `app-pages`: a page, the panel, an icon, an error's page, the theme and the fade;
- `app-forms`: a form, a dialog, a form sent twice and the message after an action;
- `app-persons`: the list of persons, the page of one, a person without a first name, the picker;
- `app-events`: a date that says less than a day, an event, a birth and a death;
- `app-relationships`: how a relationship is stored, asked for and checked;
- `app-tree`: who is in the family tree, where they stand, and whose tree opens;
- `app-kept-changes`: what is deleted and can be brought back.

**What a change adds goes into the rule of its part**, not here: this file is read in every session, so
it holds only what every session needs. A new part gets a rule and a line in this list.

## Database

- A change of schema is a new folder in `db/migrations/<14-digit UTC time>_<name>/` with `up.sql`
  and `down.sql`. **An applied migration is never edited**: the journal keeps its checksum and
  refuses a changed history. `pnpm test` fails when an `up.sql` differs from the one on `origin/dev` or
  `origin/main`, as they were last fetched.
- Tables are `STRICT`, ids are CUIDs in `TEXT`, booleans `INTEGER` with a `CHECK (x IN (0, 1))`,
  moments UTC ISO text and calendar days `YYYY-MM-DD`. An incomplete one is stored as its first day,
  with the precision in a column beside it.
- `app/data/tables.ts` follows the migrations in the same change; its test compares the two.
- The database holds the photos and documents too. A database that may hold real records is never
  deleted, rolled back or used for a check: point `DATABASE_PATH` at another file.

## Conventions

- English in code, comments, commits and issues. The interface is in Czech, in the words of the design
  canvas, and addresses the person informally; [docs/copy-context.md](docs/copy-context.md) has its
  voice and its terms. A string that is new or changed goes through `/ask-copy` before it is
  implemented. The fake app's controls are in English.
- A style takes its colours, shadows, type, corners, gaps and motion from the properties in
  `app/actions/public/styles/`, never a value of its own. The colours, shadows and font families have
  the names of the design canvas.
- `type` by default; `interface` only where merging into a library's type needs it.
- Dependencies are pinned to exact versions, never a range, so that every install is the same:
  `pnpm add <package>@<version>` writes it so, and `scripts/exact-versions.test.ts` fails on a range.
- Conventional Commits, one concise subject line. No AI attribution, such as a `Co-Authored-By` trailer,
  in a commit or in the text of a pull request.
- `dev` is the default branch and `main` holds what is released. Branch off `dev` and open the pull
  request into it; nobody pushes to either directly. [docs/\_branching-model.md](docs/_branching-model.md)
  has the rest.
- The repository is public: no secrets, and nothing about a real person, in code, tests, documents or
  issues. A real value goes only into `.env`, which Git ignores; `.env.example` names every variable the
  app reads, and a new one gets its line there in the same change.
- An agent does not read `.env`: `.claude/settings.json` denies Claude Code every `.env` and `.env.*` but
  the example. That does not stop a command which reads it without naming it, such as `grep -r` from the
  root, so search with `git grep`.

## Agent rules

Mandatory conventions, each in `.agents/rules/<name>/RULE.md`. A rule that lists its files under `paths:`
loads by itself in Claude Code, once it reads or edits one of them. Any other tool, and a plan made
before such a file is open, reads it by its path.

- `naming-no-abbreviations`: naming anything;
- `comments`: writing or editing one;
- `one-topic-per-file`: adding an action, a function or tests to a file that has some;
- `component-files`: creating a component in `app/ui/`;
- `component-api`: designing a component's props and parts;
- `layout`: choosing `display` or placing an element over another;
- `no-layout-shift`: rendering a piece conditionally or adding media;
- `css-before-js`: an island that changes how something looks or moves;
- `generic-guidance-examples`: editing a rule, a skill or this file.

Two are about a situation, not a file, so nothing loads them:

- `decide-and-inform`: before asking the user a question of architecture, product or process;
- `self-review-before-pr`: before a pull request.

## Skills and subagents

From an idea to a merged PR, one issue per context window:
`/discover-idea` → `/review-idea` → `/plan-issue` → `/implement-issue` → `/ship-issue` → `/next-issue`,
with `/run-issues` above them, and `/ask-design`, `/ask-copy`, `/log-work`, `/review-implementation` and
`/release-pr` beside them. [docs/\_workflow-skills.md](docs/_workflow-skills.md) is their map.

- `remix`: read it before changing a route, a controller, a component or a query.
- `modern-web-guidance`: search it before writing HTML, CSS or client-side JavaScript. Its guides are in
  the repository too, `.agents/skills/modern-web-guidance/guides/<topic>/<id>.md`: read the one a search
  names there when `npx` cannot reach the network, and look through a topic for what a search did not find.

Skills and rules are tracked in `.agents/`. `pnpm install` links them into `.claude/`, where Claude Code
looks, and `pnpm claude:link` does it by hand: after a pull that adds, renames or removes one. The links
are not in Git, so a worktree has its own once `pnpm install` has run there (`log 0021`).

Subagents are in `.claude/agents/`: `implementation-reviewer` reads a branch before its PR in a fresh
context, `ux-designer` answers a design question and draws it in the canvas. A subagent cannot ask
the user anything.

## For the workflow skills

- **Session**: a skill names the transcript view and the title its session takes. In the Claude desktop
  app set them with `mcp__ccd_view__set_transcript_view` and `mcp__ccd_session_mgmt__set_session_title`
  (the session is `self`), which may have to be loaded through ToolSearch. Skip it where they do not
  exist (the CLI, a cloud session).
- **The end of a stage** is a numbered list of what is open, in the order it should be done: three or four
  items of one or two lines (what, what it waits on, the command that starts it). The next skill is one
  item on it, not the list. Offer the first as a question answerable in a word. What is longer is a
  backlog, and that is `gh issue list`.
- **Gates**: `pnpm typecheck`, `pnpm lint`, `pnpm lint:css`, `pnpm format:check`,
  `pnpm run doctor`, `pnpm test` and `pnpm test:browser`. They do not depend on each other, so run them
  at once. CI runs the same ones on every pull request into `dev` and `main`
  (`.github/workflows/app.yml`); there is no Git hook.
- **Seeing a change**: `pnpm app:fake` and the Browser pane. It is the app on made-up data in
  memory at `http://127.0.0.1:44510`, and `/_fake` has its controls: the archive (the Novotný family of
  the design canvas, an empty one, a married pair, persons without events, one of 248 persons, or a family with a circle and four
  parents), a reset, the messages, the trees worth a look, the pages of persons about whom little or something unusual is known, those of missing records, and a trouble
  (slow answers, a database that cannot be saved to or read, a failure on every page). It never opens a
  database file and forgets everything when it stops or restarts, which it does after every edit of a
  source. A second one at the same time takes another port, `PORT=44520 pnpm app:fake`. A change to HMR or to how the server starts is checked with
  `PORT=3010 DATABASE_PATH=./tmp/check.sqlite pnpm dev`, or `pnpm start` with the same variables;
  without them it would migrate the database that `.env` names, or the default one.
- **Written design**: this file, the rules named `app-*`, [README.md](README.md) and the topic documents
  in `docs/`. They change in the PR that changes what they describe.
- **Design project**: `docs/design-project.md`, the canvas and its screen cutter.
- **Copy context**: `docs/copy-context.md`, in Czech, because `/ask-copy` sends its whole text to the
  copywriter. A new term of the interface goes into it in the same change.
- **Browser floor**: the current versions of Chrome, Edge, Firefox and Safari, Safari on iOS
  included.
- **Commit scopes**: `persons`, `photos`, `documents`, `tree`, `ui`, `data`, `agents`, `docs`, or none.
- **Rules**: § Agent rules, the `app-*` rules of § How the app is put together, and the `remix` and
  `modern-web-guidance` skills.
- **Traps**:
  - `oxfmt` formats `README.md` and `AGENTS.md` too, so run `pnpm format` after a change to them;
  - `pnpm doctor` is a command of pnpm itself and passes without looking at the project, so the gate is
    `pnpm run doctor`;
  - Node older than 26.6 fails in ways that look like broken code;
  - two `css()` classes on one element rank by which the page inserted first, not by their order;
  - `hmr.ts` also takes ports 3001 and 3002, or the two after `PORT`.