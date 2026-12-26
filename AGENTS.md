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
- **A page** is a `Document` with a `Page`, whose `PageHeader` holds the one `PageTitle` and the
  `PageActions`. The panel beside it lists the parts of the archive that have a page: a new one is a
  `PanelItem` in `app/ui/app-panel/component.tsx`, and its number a query in
  `app/data/count-records.server.ts`. An icon is a component of its own, `app/ui/icon-*/`,
  or `app/ui/public/icon-*/` when an island draws it. The page of one record has `Breadcrumbs` in its
  header instead, the title in a head of its own under it (`size="record"`) and its parts in
  `RecordCard`s.
- **The browser loads only what sits in `app/**/public/`** and `app/routes.ts`. A `.server.` file is
  refused. A component an island draws lives in `app/ui/public/`, one only the server draws in
  `app/ui/`.
- **Forms work without a script.** An island (`clientEntry`) is added only for what HTML cannot do.
- **A form** is a `Form` of `Field`s, each a `FieldLabel` and its control; `Field` ties the hint or the
  error to it. It ends with `FormActions`, whose `SubmitButton` keeps it from being sent twice
  (`log 0003`). Another button is a `Button`, and a link drawn as one a `ButtonLink`. One of several
  options that need a word of explanation is a `FieldTile` in `FieldTiles`.
- **A form sent twice** is saved once, and a new form does nothing for it. `Form` and `DialogForm` draw a
  `FormKey`, and `answerFormOnce()` in `app/middleware/` gives the same key with the same values the
  answer of the first submission, for an hour. It remembers only a 303, so an action that has saved its
  form answers with `redirectWithMessage()`, by which a form that stays open gets a new key, and one that
  has not returns the page. The same key with other values is another
  submission. A `QuestionDialog` has no key, so its action answers a second submission itself
  (`log 0013`).
- **A dialog with an address** is a page over another one: `Document` takes a `Dialog` as `dialog`,
  draws it open over the `Page` and makes the rest `inert`. In the `Dialog` are a `DialogHeader` with
  the `DialogTitle` and a `DialogForm` of a `DialogBody` and a `DialogFooter`. It scrolls as a whole, and
  only the footer stands at the foot of the window. Every way out is the link to `closeHref`, and
  the island `DialogGuard` asks before a change is lost (`log 0009`) and gives the focus back to the link
  that was pressed. The page under it is the one it was opened from: a dialog of a person lies over their
  page, one that corrects a relationship over the overview of their relationships, and one that is opened
  elsewhere too carries `from` in its address, which only `app/actions/persons/dialog-origin.ts` reads and
  writes (`log 0018`). When the pressed link is gone with what was deleted, `nextFocusId` names what gets
  the focus instead (`log 0019`). What has to be read before the form
  is sent again, and takes more than a sentence, is a `FormNotice` with a `FormNoticeTitle`, given as
  `notice`. A question about a record is a
  `QuestionDialog` instead, with a `QuestionDialogTitle`, what the answer does and the
  `QuestionDialogActions`.
- **A list with a search, sorting and pages** keeps them in its address, and so does the form over it.
  One file reads and writes that part of the address (`app/actions/persons/persons-view.ts`), the query
  returns one page (`app/data/person-list.server.ts`), and the screen puts `SearchField`, `SortLink`,
  `Pagination` and `EmptyNotice` together. A person in any list is a `PersonName` and a `PersonState`
  (`log 0010`). The page of a record carries that part of the address on, so it leads back to the same
  place of the list.
- **The page of a person** is `/persons/:personId`, the only address of theirs: `hrefToPerson()` in
  `app/actions/persons/persons-view.ts` writes it. `findPersonProfile()` in
  `app/data/person-profile.server.ts` reads all it says, for the page itself and for the dialogs over it.
  Its parts are `person-head.tsx`, `person-timeline.tsx`, `person-relationships.tsx` and
  `person-facts.tsx`. What the archive does not have is a `MissingFact`, a word that leads to the form
  where it is filled in. A part of the page comes with its content and is never drawn empty (`log 0018`).
  The card of the relationships leads to their overview, `/persons/relationships/:personId`, the one place
  where a relationship is corrected and deleted: `relationships-page.tsx`, its address written by
  `hrefToRelationships()` (`log 0019`).
- **What the app says after an action** is a message: `redirectWithMessage()` in `app/utils/message.ts`
  sends it with the redirect, in a cookie that the next page shows and clears. What follows from the
  action are its `notes`. How long it stays, and that it waits under the pointer or the focus, is CSS
  (`log 0004`).
- **What went wrong**: a query that saves a form runs in `refuseSave()`, so a database that refuses it
  returns the form with its values. A page for a record that is not there is `renderMissingRecord()`.
  Any other error is left to `answerErrors()` in `app/middleware/`, which draws its page.
- **The theme** follows the system until `POST /theme` keeps a choice in the cookie
  `genealogist-theme`. `app/actions/document.tsx` writes it into the `color-scheme` meta and every
  colour property holds a value for each theme, so a component never asks which one it is in
  (`log 0002`).
- **A page fades into the next one**, and a theme into the other: with the script by `fadePage()` in
  `app/actions/public/`, without it by the rule in `app/actions/document.tsx`. `motion.css` has the
  look of both. Read `log 0007` before giving anything a `view-transition-name`.
- **Data**: `app/data/tables.ts` describes the tables, `app/data/*.server.ts` hold the queries. A
  form is parsed and validated beside its controller (`person-form.ts`), never in a page.
- **A date** may say less than a day, or be a span, and is one text in a form, a `DateField` that
  `dateSpan` in `app/utils/form-date.ts` parses. `app/utils/public/date-text.ts` reads and writes it,
  `app/utils/partial-date.ts` sorts by it and counts an age, `app/data/date-columns.ts` turns it into
  columns. Where a doubt has to be said in a word, `describeDate()` in `app/utils/describe-date.ts` says it,
  also for a screen reader, which skips a question mark. `Temporal` stays out of `public/`, because not
  every browser has it (`log 0006`).
- **An event** has a type, and the app tells a birth from other events by the type's `key`, never by its
  name. The link to a person says in `role` whether the event is their `own` or only `related` to them.
  Their birth, death and state come from `findLives()` in `app/data/person-lives.server.ts`, and no
  screen that shows them reads them another way (`log 0008`). The form of a person writes the birth and
  the death as fields, so it reads the whole events with `findLifeEvents()` and saves them with
  `saveLifeEvent()`, both in `app/data/life-events.server.ts` (`log 0009`).
- **A relationship** has one of the types in `app/utils/public/relationship-types.ts` and is two rows, one from
  each side, which the database keeps together. A row reads "source is `type` of target". New and
  changed ones are written only by `app/data/relationships.server.ts`: `createRelationships()` writes both
  rows and `findRelatives()` reads the relatives of the persons it is given, so a list asks for its page only.
  Siblings come from the parents (`log 0011`), and only a sibling of whom nothing is written down has no
  `relationshipId`. `findSiblings()` in `app/utils/sibling-kinds.ts` tells a sibling, a half-sibling and a
  stepsibling apart, and nothing stores the kind: a row says `sibling`, and `Kinship` is the type of a word
  that names any of them. A stepsibling comes only from a recorded step-parent, in `stepSiblings`, and a
  written sibling whom the parents make a stepsibling stays among `siblings` with their `joiningParentIds`
  (`log 0020`). The id in an address is that of the row whose target is the person whose
  overview it is over. A form asks for a role, in which a partner of any kind is one, and
  `toRelationshipType()` makes the type of it (`log 0015`).
- **A relationship is checked in the transaction that saves it**, as `saveRelationship()` in
  `app/actions/persons/` does. `findRefusal()` in `app/data/relationship-refusal.server.ts` says why it
  cannot be, and `checkRelationship()` in `app/data/relationship-checks.server.ts` what is unlikely about
  it and what is worth knowing. The rules are in `app/utils/relationship-warnings.ts` and
  `relationship-notes.ts`, and compare dates only by `app/utils/date-bounds.ts`. A form confirms each
  warning by its key, so another choice is asked about again (`log 0016`). A relative who is new is
  written in the same transaction, and taken back with it whenever the relationship is not saved
  (`log 0017`). `changeRelationship()` asks the same about a changed one, which is away meanwhile so that
  it is not in its own way, and nothing about a change of the note alone (`log 0019`).
- **A person without a first name** is told by their role, _otec osoby Alois Malý_, wherever they have to
  be told from others. Nothing stores it: `findPersonRoles()` in `app/data/person-roles.server.ts` reads
  it, and the list of persons has it from `findPersonList()`. A list shows it as the `description` of a
  `PersonName`, a line of text as the third argument of `writePersonName()`. The last name is enough in
  a message, in the question before a change is lost, among somebody's parents and in the role of another
  person (`log 0011`).
- **A person is chosen** in a `PersonPicker`, `app/ui/public/person-picker/`, one or several, from what
  `findPersonChoices()` in `app/data/person-choices.server.ts` reads. A hidden `<select>` holds the choice
  and is the control when there is no script. The picker knows no roles: a form gives it only those who
  fit, by `findFittingRoles()` in `app/data/fitting-roles.server.ts`, and as `omission` those who do not,
  with the sentence that says why. A form hears of a new choice by the `change` of that `<select>`
  (`log 0015`). With `isNewOffered` the menu ends with the offer of a new person under the typed name. The
  picker writes nobody down: it sends `NEW_PERSON_EVENT`, and the form around has the fields, the
  `CorePersonFields` (`log 0017`). A search among names, here and in the list, is
  `app/utils/public/search-words.ts` (`log 0014`).
- **What can be taken back** is deleted and changed through `keepChange()` in
  `app/data/kept-changes.server.ts`, which keeps the earlier rows for an hour, and `undoChange()` brings
  them back. A person is deleted only by `deletePerson()` in `app/data/person-deletion.server.ts`, with
  the events that nobody else is linked to. A new table that points at a person, an event or a
  relationship is added there (`log 0012`). A relationship is deleted with either of the two, or by
  `deleteRelationship()` in `app/data/relationship-deletion.server.ts`. What has come since goes first: a relationship that would
  close a circle or be a second one of partners is not brought back, and the message says so
  (`log 0019`).

## Database

- A change of schema is a new folder in `db/migrations/<14-digit UTC time>_<name>/` with `up.sql`
  and `down.sql`. **An applied migration is never edited**: the journal keeps its checksum and
  refuses a changed history.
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
- Dependencies are pinned to exact versions.
- Conventional Commits, one concise subject line, no AI-attribution trailers.
- `dev` is the default branch and `main` holds what is released. Branch off `dev` and open the pull
  request into it; nobody pushes to either directly. [docs/\_branching-model.md](docs/_branching-model.md)
  has the rest.
- The repository is public: no secrets, and nothing about a real person, in code, tests, documents or
  issues. `.env` is tracked, so nothing secret goes into it.

## Agent rules

Mandatory conventions. Read the relevant file before acting.

- **Decide and inform**, before asking the user a question of architecture, product or process:
  `.agents/rules/decide-and-inform/RULE.md`.
- **Naming without abbreviations**, naming anything: `.agents/rules/naming-no-abbreviations/RULE.md`.
- **Comments**, writing or editing one: `.agents/rules/comments/RULE.md`.
- **Package versions**, installing or raising a dependency:
  `.agents/rules/package-versions/RULE.md`.
- **One topic per file**, adding an action, a function or tests to a file that has some:
  `.agents/rules/one-topic-per-file/RULE.md`.
- **Component files**, creating a component in `app/ui/`: `.agents/rules/component-files/RULE.md`.
- **Component API**, designing a component's props and parts:
  `.agents/rules/component-api/RULE.md`.
- **Layout**, choosing `display` or placing an element over another: `.agents/rules/layout/RULE.md`.
- **No layout shift**, rendering a piece conditionally or adding media:
  `.agents/rules/no-layout-shift/RULE.md`.
- **CSS before JS**, an island that changes how something looks or moves:
  `.agents/rules/css-before-js/RULE.md`.
- **Self-review before a PR**: `.agents/rules/self-review-before-pr/RULE.md`.
- **Generic guidance examples**, editing a rule, a skill or this file:
  `.agents/rules/generic-guidance-examples/RULE.md`.

## Skills and subagents

From an idea to a merged PR, one issue per context window:
`/discover-idea` → `/review-idea` → `/plan-issue` → `/implement-issue` → `/ship-issue` → `/next-issue`,
with `/run-issues` above them, and `/ask-design`, `/ask-copy`, `/log-work`, `/review-implementation` and
`/release-pr` beside them. [docs/\_workflow-skills.md](docs/_workflow-skills.md) is their map.

- `remix`: read it before changing a route, a controller, a component or a query.
- `modern-web-guidance`: search it before writing HTML, CSS or client-side JavaScript.

Skills are tracked in `.agents/skills/` and linked into `.claude/skills/` by
`pnpm claude:skills:link`; run it after cloning and after a pull that adds a skill.

Subagents are in `.claude/agents/`: `implementation-reviewer` reads a branch before its PR in a fresh
context, `ux-designer` answers a design question and draws it in the canvas. A subagent cannot ask
the user anything.

## For the workflow skills

- **Gates**: `pnpm typecheck`, `pnpm lint`, `pnpm lint:css`, `pnpm format:check`,
  `pnpm run doctor`, `pnpm test` and `pnpm test:browser`. They do not depend on each other, so run them
  at once. CI runs the same ones on every pull request into `dev` and `main`
  (`.github/workflows/app.yml`); there is no Git hook.
- **Seeing a change**: `pnpm app:fake` and the Browser pane. It is the app on made-up data in
  memory at `http://127.0.0.1:44510`, and `/_fake` has its controls: the archive (the Novotný family of
  the design canvas, an empty one, a married pair, or one of 248 persons), a reset, the messages, the pages of
  persons about whom little or something unusual is known, those of missing records, and a trouble
  (slow answers, a database that cannot be saved to or read, a failure on every page). It never opens a
  database file and forgets everything when it stops or restarts, which it does after every edit of a
  source. A change to HMR or to how the server starts is checked with
  `PORT=3010 DATABASE_PATH=./tmp/check.sqlite pnpm dev`, or `pnpm start` with the same variables;
  without them it would migrate the database in `.env`.
- **Written design**: this file, [README.md](README.md) and the topic documents in `docs/`. They
  change in the PR that changes what they describe.
- **Design project**: `docs/design-project.md`, the canvas and its screen cutter.
- **Copy context**: `docs/copy-context.md`, in Czech, because `/ask-copy` sends its whole text to the
  copywriter. A new term of the interface goes into it in the same change.
- **Browser floor**: the current versions of Chrome, Edge, Firefox and Safari, Safari on iOS
  included.
- **Commit scopes**: `persons`, `photos`, `documents`, `tree`, `ui`, `data`, `agents`, `docs`, or none.
- **Rules**: § Agent rules, and the `remix` and `modern-web-guidance` skills.
- **Traps**:
  - `oxfmt` formats `README.md` and `AGENTS.md` too, so run `pnpm format` after a change to them;
  - `pnpm doctor` is a command of pnpm itself and passes without looking at the project, so the gate is
    `pnpm run doctor`;
  - Node older than 26.6 fails in ways that look like broken code;
  - two `css()` classes on one element rank by which the page inserted first, not by their order;
  - `hmr.ts` also takes ports 3001 and 3002, or the two after `PORT`.