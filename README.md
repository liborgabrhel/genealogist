# Genealogist

Web application for managing genealogical data and family history: persons, their
relationships and events, photos and documents.

It is a [Remix 3](https://remix.run) app on Node.js with an SQLite database
(`node:sqlite` through `remix/data-table`). Node runs the TypeScript sources
directly, so there is no build step.

## Development

Node.js 26.6 or newer and [pnpm](https://pnpm.io/installation) are required. The
version of pnpm is `packageManager` in `package.json`; an installed pnpm switches
to it by itself.

```bash
pnpm install
pnpm dev
```

The app runs on `http://localhost:3000` and updates the page as you edit.

| Command                                   | What it does                              |
| ----------------------------------------- | ----------------------------------------- |
| `pnpm dev`                                | Development server with HMR               |
| `pnpm app:fake`                           | The app on made-up data, see below        |
| `pnpm start`                              | The same server in production mode        |
| `pnpm test`                               | Tests (`remix test`)                      |
| `pnpm test:browser`                       | Tests in Chromium, see below              |
| `pnpm typecheck`                          | TypeScript                                |
| `pnpm lint`, `pnpm lint:css`              | oxlint, Stylelint                         |
| `pnpm format`                             | oxfmt                                     |
| `pnpm run doctor`                         | Checks the project against Remix's layout |
| `pnpm routes`                             | Lists the routes and who answers them     |
| `pnpm db:status`, `:migrate`, `:rollback` | The state of the migrations, by hand      |

The tests in a browser are the files `*.test.e2e.ts`. They need Playwright's Chromium, downloaded once
with `pnpm exec playwright install --only-shell chromium`.

### The fake app

`pnpm app:fake` runs the app on a made-up family in memory, so a page can be tried without
touching a real archive. The page of controls at `http://127.0.0.1:44510/_fake` changes the data,
shows a message, and lets the app answer slowly, fail, or find its database locked or unreadable.
`PORT` changes the port.

## Configuration

The app needs no configuration. To change a variable, copy `.env.example` to `.env`, which Git ignores,
and set it there:

```bash
cp .env.example .env
```

- `DATABASE_PATH`: the SQLite file, `./db/genealogist.sqlite` by default
- `PORT`: `3000` by default
- `HOST`: the address the production server listens on, `127.0.0.1` by default, so
  only this computer can open the app

The app has no sign-in. With a wider `HOST`, such as `0.0.0.0`, anybody on the same
network can read, change and download the whole archive. `pnpm dev` and
`pnpm app:fake` ignore it and never leave this computer.

## Database

The schema is the SQL in `db/migrations`, one folder with `up.sql` and `down.sql`
per change. The app applies pending migrations when it starts. A migration that
has run is never edited; a change is a new one. `app/data/tables.ts` describes the
tables for typed queries, and a test holds it to the migrations.

The `db:*` commands open the database named in `.env`, or the default one, like the app. `db:rollback`
asks nothing: it reverts the newest migration together with what was written since that
only the new schema can hold, such as whose event it is or every incomplete date.

What was deleted in the app stays in the file for an hour, so that it can be brought back. Then the
running app removes it, or the next start does. A backup made before that still holds it. The same
goes for the answer to each saved form, which can name a person.

Photos and documents are stored in the database, so its file is the whole archive.
Back it up while the app runs with `sqlite3 db/genealogist.sqlite ".backup copy.sqlite"`.

## Files

A photo may have at most 50 MB; a larger one comes back with the form. AVIF, GIF,
JPEG, PNG, WebP and PDF files open in the browser at their address. Anything else,
an SVG or an HTML page included, is downloaded, because it could run a script.

## Layout

- `app/routes.ts`: the URLs
- `app/actions/`: a controller for each group of routes, with its pages and forms
- `app/ui/`: shared components
- `app/data/`: the database, the tables and the queries
- `app/fake/`: the fake app and its made-up archives
- `public/` inside `app/`: the only code the browser may load
- `public/` in the root: static files served as they are

## Working with agents

[AGENTS.md](AGENTS.md) is the guide for agents, and `docs/_workflow-skills.md` the map of the skills
that carry an issue from an idea to a merged PR. `pnpm install` links the skills and rules from
`.agents/` to where Claude Code looks for them. After a pull that adds one, do it by hand:

```bash
pnpm claude:link
```

## Docker

```bash
docker build -f docker/Dockerfile -t genealogist .
docker run -p 127.0.0.1:3000:3000 -v genealogist-data:/data genealogist
```

Inside the container the app listens on every address, so the `127.0.0.1` in `-p`
is what keeps it on this computer. Without it Docker opens the port to the network.