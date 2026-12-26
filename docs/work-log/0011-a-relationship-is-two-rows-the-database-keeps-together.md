# 0011. A relationship is two rows the database keeps together, and its type is a column

- Date: 2026-12-25
- Later: 0020
- Issues: #28

## Context

The first schema had `relationships` and a table `relationship_types` with free text, and nothing in the
app read either. The list of persons, the record of a person and the tree all need to know who is whose
parent, and all of them ask from either side.

A person has to have only a last name. A list of such persons is a list of the same word, so the epic
wanted something that tells them apart.

## Outcome

**The type is a column with nine fixed values**, held by a `CHECK`: `parent`, `child`, `spouse`,
`ex-spouse`, `partner`, `ex-partner`, `step-parent`, `step-child` and `sibling`. There is no table of
types. The Czech word depends on the sex of the person, so a row of such a table would have nothing to
show.

**A relationship is two rows, one from each side** (14a), and a row reads "source is `type` of target".
A generated column holds the type the other row has to have, and a deferred foreign key points at that
row. One side alone cannot be committed, and deleting one side deletes the other.

**The database also refuses** a person related to themselves and the same relationship twice.

**A sibling comes from a shared parent.** `findRelatives()` puts the parents it shares beside each of
them, and `isWritten` when somebody wrote them down as siblings. That is for a sibling whose parents are
not known (14b), and nothing refuses it beside a shared parent.

**A person without a first name is told by their role** (12p), such as _otec osoby Alois Malý_. It is
worked out at each reading and stored nowhere, so it follows a corrected relationship by itself.

## What follows

- Both rows of a relationship are written in one transaction, which `createRelationships()` does. Bringing
  a deleted relationship back has to do the same.
- The database does not look past one pair. It accepts two persons who are each other's parent, a cycle,
  and a spouse who is a former spouse too. Checks of a whole line belong to the app (#35).
- A new type that is the same from both sides needs only the constraint `relationships_type_is_known`
  changed. One with an inverse of its own means building the table again, because the key stands on the
  generated column.
- The list reads the relatives of the persons on its page, not of the archive. The large archive of the
  fake app, 248 persons, is answered in about 23 ms.
- The migration keeps what it can read. A row with a type it does not know, or from a person to
  themselves, becomes a line in the note of the target. The way back does not restore the original
  wording of a type, joined duplicates or those lines.

## Turned down

- **A table of types with keys**, as the issue asked. Nobody may change its rows, and each query would
  need a join to learn what a constant says.
- **One row for a relationship**, read from both sides. Every query would ask twice and turn the type
  round.
- **Two rows held together only by the code.** A row written by hand would leave a parent whose child does
  not know about them.
- **The number of parents in the list**, as the issue asked. The names say the number too (12o).
