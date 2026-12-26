# 0016. An impossible relationship is refused with its reason, and an unlikely one is confirmed by what the warning says

- Date: 2026-12-25
- Later: 0017, 0019
- Issues: #35

## Context

`saveRelationship()` answered every misfit with one sentence (log 0015), and nothing was said about a
relationship that can be stored and is hardly true, such as a parent younger than the child. The dates in
the archive are often only years, spans or guesses (log 0006), so a rule that reads them as days would
raise false alarms.

## Outcome

**There are three answers.** What cannot be true is refused: a person related to themselves, a circle, a
duplicate. What is unlikely is saved once it is confirmed: a parent younger than the child, at an unlikely
age, or a third one. What is only worth knowing is said after the save: no wedding of a married pair,
siblings gained, somebody living who was born too long ago (14c).

**One judge refuses.** `findRefusal()` in `app/data/relationship-refusal.server.ts` gives the reason, and
for a circle the shortest line from the ancestor down. `findFittingRoles()` asks the same judge, so what a
form offers and what the save takes cannot part. It passes each person once, so a circle that is already
stored does not stop it.

**The rules are functions without a database or a page**, `app/utils/relationship-warnings.ts` and
`app/utils/relationship-notes.ts`. `checkRelationship()` in `app/data/` reads what they need.

**A date speaks by its limits.** `findBounds()` in `app/utils/date-bounds.ts` turns a date into its first
and last possible day. A warning comes only when even the most favourable days are unlikely. A date that is
_around_ a year or unknown has no limits and never warns.

**The limits are 15 years for the youngest parent, 55 for the oldest mother, 80 for any other parent, and
105 for somebody living.** One whose sex is not stated has the wider limit.

**A confirmation belongs to what was read.** The form that comes back carries a key for each warning, made
of its kind, the persons and every fact its sentence states. The save finds the warnings again in its
transaction and stores the relationship only when each of them has its key there. Another person, another
role or a date corrected meanwhile is asked about again.

**The second press of a double click sends nothing.** The answer can arrive between the two, and the second
one would confirm a warning nobody has read. The `SubmitButton` stops it for every button of its form, in
every form: by the count of a click, and by half a second between two taps, which are not counted. A
keyboard is let through.

**The strip knows by CSS that it is out of date.** A `FormNotice` is given the selector of the form with
the answers it is about, and turns grey for any other, without a script too (14k).

**Notes travel in the message.** A message can hold up to three, each with a link, and stays ten seconds
for each. The last ones are left out when the cookie would be too long (log 0004).

## What follows

- `checkRelationship()` and `findRefusal()` need no form. Whatever else makes a relationship, a new person
  from the dialog (#36), a correction (#37) or joined persons (#54), asks them too.
- Nothing looks back: a circle or a third parent that is stored already is not reported.
- `undoChange()` (log 0012) brings the relationships of a deleted person back without asking
  `findRefusal()`. When their ancestor has become a child of their descendant within that hour, the
  circle closes.
- The list of the probably dead (#71) uses the limit of 105 years from `relationship-notes.ts`.
- The limits are guesses. A family in which they warn often without a reason is a reason to move them.

## Turned down

- **One tick that confirms everything.** Somebody who changes the person after the warning would confirm
  what they have not read.
- **Keeping the warnings on the server until the confirmation.** The key does the same without a state that
  has to expire.
- **An age counted from the years alone.** A year against a year can be wrong by almost one, which at the
  limit is a false alarm.
- **A warning of a parent who died before the birth.** Nobody asked for it, and a father can die before his
  child is born.
