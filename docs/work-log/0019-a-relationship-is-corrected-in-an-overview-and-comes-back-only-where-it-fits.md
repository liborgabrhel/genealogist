# 0019. A relationship is corrected in an overview of its own, and comes back only where it still fits

- Date: 2026-12-26
- Later: 0020
- Issues: #37

## Context

A relationship could be added (log 0015) and not corrected or deleted. The card on the page of a person
(log 0018) has no room for it: it is 384 px wide, and tells the siblings from the parents by a number only.
Bringing a deleted person back put all their relationships back without asking `findRefusal()`, so it
could make somebody their own ancestor (log 0016).

## Outcome

**The overview is a page**, `/persons/relationships/:personId` (14b), and not a dialog over the page of the
person, because the dialogs that correct a relationship lie over it and one dialog cannot lie over another.
What is written down has its note and both actions. A sibling who comes from the parents has neither and
says which parents are shared (14s).

**The address of a relationship is the row whose target is the person.** A relationship is two rows
(log 0011), and the id of the right one already says over whose overview the dialog lies. An edit keeps the
ids of both rows, even when a parent becomes a child, so the address stays on the same side.

**An edit changes what the two are to each other and the note, never who they are.** In a transaction it
takes the relationship away, asks the same questions as for a new one and writes it again, so it is in its
own way neither as a duplicate nor as a part of a circle. An edit of the note alone asks nothing: what was
confirmed once would be asked about again. The form knows beforehand which roles would be refused, by
`findChangeRefusals()`, and does not let them be chosen (14w).

**A deletion is asked about first**, in a `QuestionDialog` (14x), because what goes with it is not seen in
the row: the note, and the siblings whom only this parent made siblings. The question is sent with
the `updated_at` of what it was asked about, and is asked again when somebody has changed the relationship
or its note by then.

**What comes back is judged against what has come since.** `takeAwayClashes()` in
`app/data/relationship-clashes.server.ts` runs within `undoChange()` after all rows are back, so their order
does not matter. It takes away again what would close a circle or make the two partners twice. What clashed
in the archive already at the moment of the deletion comes back as it was. Where that cannot be told, because
a row was edited since or the moment is over an hour old, the relationship stays out: it can be written
again, and a circle would not be noticed.

**A single relationship that clashes is refused whole**, stays kept and can be tried again within the hour.
**A person always comes back**, without the relationships that clash, and the message names them. All of them
that lie on the circle are left out, because the archive cannot tell which one is wrong.

**After a deletion the focus goes to the neighbour in the group.** The pressed link is gone, so the dialog
carries `nextFocusId`, and the title of the page is the last resort (14y).

## What follows

- A half-sibling and a stepsibling (#109) take the place of the word _bratr_ in the row of a sibling. The
  shared parents are already said beside it.
- Whatever else brings relationships back through `undoChange()`, joined persons (#54) among them, is judged
  too and has to say what was left out. `takeAwayClashes()` knows only relationships that were deleted. One
  that the change moved to somebody else would have to be moved back, not taken away.
- A new kind of what can be taken back is a line in `app/data/kept-change-kinds.ts` and needs no migration.
- An edit cannot be taken back. The earlier choice can be written again in the same form.
- The line of a circle (14d) is read, not pressed: it does not lead to the relationships in it.

## Turned down

- **Exchanging the other person in the edit.** A relationship to somebody else is another one, with its own
  checks and note.
- **Refusing to bring back a person whose relationship would close a circle.** After an hour they would be
  lost for one wrong relationship of somebody else.
- **Leaving out only one relationship of a circle.** The archive would choose which of them is right.
- **A button of its own for a sibling who need not be written down.** _Smazat_ does the same, and a
  sentence beside it says why (14s).
- **A deletion without a question**, since it can be brought back for ten seconds. The lost siblings would
  go unnoticed, and _Smazat_ stands next to _Upravit_.
