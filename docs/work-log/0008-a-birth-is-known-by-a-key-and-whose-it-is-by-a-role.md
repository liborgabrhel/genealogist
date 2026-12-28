# 0008. A birth is known by the key of its type, and whose it is by a role

- Date: 2026-12-25
- Later: 0029
- Issues: #25

## Context

The type of an event was any text, and a link between a person and an event did not say whose event it
is. So nothing could read the years of a person: the birth of a son is on his mother's timeline too
(13a, 15a), and is not her birth. Records written before this say neither.

## Outcome

**The types are a table and the app recognises five of them by a key**: `birth`, `death`, `marriage`,
`divorce` and `moving`. The keeper may rename any type. One that they write themselves has no key.

**A link has a role.** `own` is the person's event, `related` is somebody else's that belongs on their
timeline. It does not say that they were there: a grandson may be born in another country. NULL is a link
older than the roles, and counts for neither.

**A life is read in one place.** `findLives()` gives the birth, the death and the state of each person
asked for, from their own events. A person is living, or deceased with an age where one can be counted.
A death of their own makes them deceased even when they are marked as living, and so does the missing
mark without any death (00c).

**The migration joins by spelling and says when it does not know.** Texts that differ in case, accents or
outer spaces are one type. An event of a single person becomes theirs. The role stays NULL for an event of
more persons, for the death of somebody marked as living and for the second birth or death of one person.

## What follows

- The migration cannot see one mistake: the birth of a son that was linked to his mother alone is now
  hers. The role of an event that exists can be corrected in the app only with #34.
- The form for a new person starts with _Žijící_ on, so a death left open may be the person's own with the
  mark forgotten. Until its role is written, they are shown as living.
- **At most one own birth and one own death a person** is held by `checkEvents()` in the form, not by the
  database, which knows the type only through another table. Whatever else writes a link or changes a
  type has to hold it too: #33, #34, #54 and #77.
- `saveEventTypes()` finds a type without regard to case and accents. The field of #33 and the tidying of
  #76 have to compare names the same way, or a second _Křest_ appears.
- A type with a key cannot be deleted or joined into one without a key (#76, #77): the lives are read by it.
- An event without a name is written as its type and its owners. `listEvents()` does it for the form.
- Rolling the migration back loses the roles, and the way up works them out again without what was
  corrected since.

## Turned down

- **Recognising a birth by the name of its type.** Renaming the type would take everybody's birth away.
- **The birth and the death as columns of the person.** They have a place, a note, photos and documents
  like any other event, and would be kept in two places.
- **Guessing the role from the name of the event or the age of the persons.** A wrong guess looks like a
  record, and an open one can be asked about.
- **Joining types by meaning**, as _Svatba_ with _Sňatek_. That is the keeper's decision (#77).
- **A role for being present.** Nobody has written who was, and the timeline does not need it.
