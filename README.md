# Genealogist

Web application for managing genealogical data and family history: persons, their
relationships and events, photos and documents.

It is a [Remix 3](https://remix.run) app on Node.js with an SQLite database
(`node:sqlite` through `remix/data-table`). Node runs the TypeScript sources
directly, so there is no build step.

## Development

Node.js 26.6 or newer is required.

```bash
npm install
npm run dev
```

The app runs on `http://localhost:3000` and updates the page as you edit.

| Command                                      | What it does                              |
| -------------------------------------------- | ----------------------------------------- |
| `npm run dev`                                | Development server with HMR               |
| `npm start`                                  | The same server in production mode        |
| `npm test`                                   | Tests (`remix test`)                      |
| `npm run typecheck`                          | TypeScript                                |
| `npm run lint`, `npm run lint:css`           | oxlint, Stylelint                         |
| `npm run format`                             | oxfmt                                     |
| `npm run doctor`                             | Checks the project against Remix's layout |
| `npm run routes`                             | Lists the routes and who answers them     |
| `npm run db:status`, `:migrate`, `:rollback` | The state of the migrations, by hand      |

## Configuration

Variables are read from `.env`:

- `DATABASE_PATH`: the SQLite file, `./db/genealogist.sqlite` by default
- `PORT`: `3000` by default

## Database

The schema is the SQL in `db/migrations`, one folder with `up.sql` and `down.sql`
per change. The app applies pending migrations when it starts. A migration that
has run is never edited; a change is a new one. `app/data/tables.ts` describes the
tables for typed queries, and a test holds it to the migrations.

The `db:*` commands open the database named in `.env`, like the app. `db:rollback`
asks nothing: it reverts the newest migration together with what its tables hold.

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
- `public/` inside `app/`: the only code the browser may load
- `public/` in the root: static files served as they are

## Working with agents

[AGENTS.md](AGENTS.md) is the guide for agents, and `docs/_workflow-skills.md` the map of the skills
that carry an issue from an idea to a merged PR. Link the skills once per clone:

```bash
npm run claude:skills:link
```

## Docker

```bash
docker build -f docker/Dockerfile -t genealogist .
docker run -p 3000:3000 -v genealogist-data:/data genealogist
```