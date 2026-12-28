# 0017. A new relative is written in the form of the relationship and saved with it

- Date: 2026-12-26
- Later: 0025
- Issues: #36

## Context

The dialog of a relationship offered only persons of the archive. For anybody else it had to be left, the
person added from the list and the dialog opened again. The issue asked for a way to the form of a person
and back, and for nothing half written when somebody gives up on the way. A person saved before the
relationship would stay in the archive alone whenever the second step did not follow.

## Outcome

**The two are saved at once or not at all.** The fields of the new person are in the same form, and
`saveRelationship()` in `app/actions/persons/` writes the person and the relationship in one transaction.

**The new person is checked as a row.** They are written first, `findRefusal()` and `checkRelationship()`
ask about them as about anybody, and the transaction is taken back when the answer is not a saved
relationship. A question that waits for a confirmation leaves nothing behind.

**A warning names a new person by their name.** Their id is another one at each attempt, so the key of
log 0016 holds the word `new` and the name in its place. Another name or another date is asked about again.

**`relativeSource` says where the other person comes from**, `archive` or `new`. It is a switch of the
form and CSS shows the fields that belong to it, so it works without a script (14o). Whatever the other
source holds stays in the form and is not read. When the archive has nobody else, it is a hidden field.

**The form has only what the checks and the words of a relationship need**: the names, the sex, the birth
and the death. `CorePersonFields` draws them here and in the form of a person.

**The picker only offers.** With `isNewOffered` its menu ends with a row for the typed name (14p). It
empties itself and sends `NEW_PERSON_EVENT`, and the form around decides what a new person is. The row is
marked by itself only when nobody was found and nobody is left out, so one Enter does not write down for a
second time somebody the archive has.

**The last word of a typed name is the last name.** It stands in the fields at once, where it can be put
right.

**A circle offers a namesake.** Its button sends the form with `namesakeOf`, saves nothing and returns the
form with the name of the chosen person as a new one (14d).

## What follows

- A picker that offers a new person cannot make its `<select>` `required`: hidden without a script, it
  would stop the form without a word. The server asks for the choice then.
- The island of the picker and the one of the preview are two, `RelatedPerson` and `RelationshipPreview`,
  because the fields of the person stand between them. A `Field` that the server draws inside the props of
  an island gets the same id as every other one there.
- An island that draws something else than the server did once it has read the form reads it in a microtask.
  In a queued task the browser may still be taking the page over, and reports a mismatch.
- The strip with a warning turns grey when the role or the source changes, and not when a date of the new
  person is rewritten, because CSS does not see typed text. The save asks again then, so nothing passes
  unread.
- The nationality, the religion, the note and the other events of a new person are added by editing them.
- The form of an event (#33) and the upload of photos (#44) can offer a new person by the same row, once
  they have a place for their fields.

## Turned down

- **Leaving for the form of a person and coming back.** The person would be there before the relationship,
  or the half-written relationship would have to travel in the address.
- **Saving the person first and deleting them when the dialog is left.** A closed window cleans nothing up.
- **The checks written once more for a person without a row.** The two would part with the next rule.
- **The whole form of a person in the dialog.** It would be twice as long, for data that no check reads.
