# 0012. What is deleted is gone at once and kept beside the archive for an hour

- Date: 2026-12-25
- Issues: #31

## Context

Nothing in the app could be deleted. The design offers _Vrátit_ for 10 seconds after a deletion (12d,
12s), and joining two records (#54, #77) will need the same way back for rows it changed.

A person has rows in eight tables, relationships are two rows held together (`log 0011`), and a birth is
an event that may be nobody else's (`log 0008`).

## Outcome

**The rows are deleted or changed at once, and what they were is written into two tables**, decision 8
of 03a. `kept_changes` is one thing somebody did, `kept_rows` are its rows in order: a deleted one whole,
a changed one with the changed columns before and after. `keepChange()` keeps and writes in one step, and
`undoChange()` takes the rows back in the opposite order.

**Taking back never overwrites and never invents.** A column that somebody corrected since stays
corrected. A row whose other side is gone is left out, and the message says so. It stays kept, so when
the other person comes back too, their relationship comes with them.

**An event that nobody else is linked to is deleted with the person.** The app shows events only through
persons, so nothing would lead to it any more. An event that is linked to somebody else stays, as photos
and documents do.

**A change is kept for an hour**, clearly longer than the message, which waits under the pointer and on
a page without a script. It is removed when the app starts and every five minutes while it runs. It is
final sooner when a migration changes the schema meanwhile.

**Removed means gone from the file.** `secure_delete` overwrites what was deleted, and the write-ahead
log is emptied after each clean-up.

**Asking twice is answered once.** A second deletion offers the way back of the first, and a second
return says the same as the first.

## What follows

- What can be taken back is written through `keepChange()`, never beside it. A new thing to take back is
  a kind in `kept-change-kinds.ts`, and one change may hold any number of rows and records.
- A new table that points at a person, an event or a relationship has to be handled by `deletePerson()`.
  A test compares the whole database before and after, and another walks the foreign keys.
- A kept row is JSON and refuses the content of a file. Deleting a photo or a document needs another
  place for it.
- The deleted rows lie in the database for up to an hour, so a backup made then holds them. A backup
  meant for somebody else has to leave these two tables out.
- An event that two persons share, deleted with the second of them within that hour, does not come back
  with the first one alone. The message says that a link is missing.
- _Žijící_ over a recorded death and an emptied birth still delete an event for good.

## Turned down

- **A column `deleted_at`.** Every query, count and derived sibling would have to know of it, and it
  does nothing for a changed row.
- **Memory of the process.** A restart within the 10 seconds would lose the person.
- **The session extension of SQLite.** Node can record and apply a changeset, not turn it round.
- **Triggers on every table.** Each migration would have to keep them up.
- **Events that all stay**, as the first drawing of 12d said. A birth would be left without anybody and
  without a way to it.
