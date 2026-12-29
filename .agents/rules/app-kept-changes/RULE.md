---
name: app-kept-changes
description: |
  How something is deleted so that it can be brought back for an hour.

  Trigger for:
  - Deleting a person, a relationship or an event, or bringing one back
  - Adding a table that points at a person, an event or a relationship
paths:
  - "app/actions/persons/{delete,deletion,event-deletion,relationship-deletion,restore,restoration}-*.{ts,tsx}"
  - "app/data/{change-refusals,event-deletion,kept-change*,person-deletion,relationship-clashes,relationship-deletion,remove-expired-rows,undo-change}*.ts"
  - "app/data/tables.ts"
  - "db/migrations/**/*.sql"
---

# What can be taken back

- **It is deleted and changed through `keepChange()`** in `app/data/kept-changes.server.ts`, which keeps
  the earlier rows for an hour, and `undoChange()` brings them back.
- **A person** is deleted only by `deletePerson()` in `app/data/person-deletion.server.ts`, with the
  events that nobody else is linked to. A new table that points at a person, an event or a relationship
  is added there (`log 0012`).
- **A relationship** is deleted with either of the two, or by `deleteRelationship()` in
  `app/data/relationship-deletion.server.ts`.
- **An event** is deleted by `deleteEvent()` in `app/data/event-deletion.server.ts`, for everybody it is
  linked to. It comes back whole or not at all: another own birth or death of any of its owners refuses it, and
  so does a mark of the living younger than the deletion, or any mark for a link that waited since an earlier
  one. It can be tried again. Only the link of somebody who is not in the archive is left out, and waits for
  them (`log 0030`). An event that had nobody comes back, and one whose persons are all gone does not
  (`log 0031`).
- **The question before a deletion** sends what it was asked about, and is asked again when that has changed.
- **What has come since goes first**: a relationship that would close a circle or be a second one of
  partners is not brought back, and the message says so (`log 0019`). Nor is the link to an event that has
  been corrected since into a second own birth or death of the person (`log 0029`).
