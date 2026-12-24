# 0001. The app runs on Remix 3 and `node:sqlite`

- Date: 2026-12-24

## Context

The app was started on React Router 7, React 19, Prisma and Tailwind, and its dependencies had
fallen far behind. The owner works on other applications built with Remix 3 and wanted this one to
work the same way, without Prisma.

## Outcome

Remix 3 (the single `remix` package) serves the app: its router, components, asset server, schema
validation and test runner. The database is SQLite through `node:sqlite` and `remix/data-table`,
and its schema is plain SQL in `db/migrations`, applied when the app starts. Node runs the
TypeScript sources, so there is no build.

## What follows

- `app/data/tables.ts` describes the tables for typed queries and `app/data/tables.test.ts` holds it
  to the migrations. Nothing is generated.
- Photos and documents stay in the database as blobs, so one file is the whole archive.
- A calendar date, such as an event's, is stored as `YYYY-MM-DD` text, a moment as UTC ISO text.
- Pages are HTML from the server and the forms work without a script. Only the repeated event
  fields and the choice of a photo's type are hydrated.
- The forms differ from the old ones in three things. Spaces around a text are trimmed, and a text of
  spaces alone counts as empty. A field left empty is reported by the browser first, one at a time.
  A person's _Is Alive_ starts checked.
- An address is matched to the letter: `/persons/` and `/Persons` are not `/persons`, and answer 404.
- `app/actions/public/fetch-page.ts` hands Remix's `run()` a server error as a page that is drawn. By
  default it would throw, and the person would see the old page under the new address.
- The tables start empty: there was no database to carry over. A `data.db` made by the Prisma schema
  cannot be opened by this app.

## Turned down

- **Raising React Router, React and Prisma to their latest versions.** The same effort for a stack
  the owner no longer works in.
- **Prisma with Remix 3.** `remix/data-table` covers what the app needs with no generated client.
