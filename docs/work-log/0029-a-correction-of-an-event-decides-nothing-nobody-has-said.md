# 0029. A correction of an event decides nothing that nobody has said

- Date: 2026-12-28
- Issues: #34, #140

## Context

An event could be written and never corrected, but for the birth and the death in the form of a person
(log 0009). Links from before the roles (log 0008) could be put right only by a query, and a death that was
taken from a person could not be given back. The form of a new event (log 0027) has the same fields, but an
event that is already there brings what that form never writes: a link without a role, a description, and a
birth whose date is a span.

## Outcome

**The address names the person and the event**, `/persons/edit-event/:personId/:eventId`. An event belongs to
several persons, and the form lies over the page of the one it was opened from.

**A link without a role stays so.** The form asks about each such person by name (15k) and _Nechat bez
zařazení_ is one of the answers. Such a person is enough for an event to be saved, so that correcting a
place does not make anybody guess whose the event is.

**A death turns _Žijící_ off, and its loss does not turn it on.** The archive does not keep whether the
person was marked as living before, so the app says who is left without a death and leads to their form.

**What the correction leaves alone is not judged again.** A date that is the same under the same type is
kept, though a new birth could not be a span, and a death before a birth that was there already does not stop
a note from being saved. A new type, date or owner is judged as in a new event, and the event itself is
left out of the check for a second birth or death.

**Of two windows the later save wins**, as with a person and a relationship. Only the answer _Nechat bez
zařazení_ gives way: it leaves a place that another window has given meanwhile, and the person is judged by it.

## What follows

- `EventFields`, `checkEvent()` and `parseEventCorrection()` need no page of a person. The page of all events
  (#48) adds an address of its own for the same form.
- `findWithoutDeath()` and `describeLostDeaths()` say the same after a death is deleted (#141).
- The description has a field only where there is one. Once no event has any, the field and the column can go.
- The type of an event can change now while somebody linked to it is deleted. `undoChange()` therefore judges
  such a link once the rest of the person is back, and leaves it out when it would be a second own birth or death.
- The link on the timeline is found again by its address, so the event may change its name with the save.

## Turned down

- **`/events/:eventId` as the address.** There is no page of events yet for the form to lie over.
- **Refusing a save until everybody is placed.** It would turn an honest gap into a guess.
- **Turning _Žijící_ on again.** Somebody whose death was linked by mistake may still be long dead.
- **Refusing a correction because another window has saved one meanwhile**, as the question before a deletion
  does. What was lost there can be typed again, and the two forms of a person and a relationship do not ask.
