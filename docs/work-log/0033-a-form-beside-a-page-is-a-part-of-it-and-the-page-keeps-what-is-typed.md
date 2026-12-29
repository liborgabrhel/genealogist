# 0033. A form beside a page is a part of it, and the page keeps what is typed

- Date: 2026-12-29
- Issues: #48, #148

## Context

Whoever copies a register looks at what the archive already has while writing (15w). The form of a new event was only
a dialog over the page of a person, and a dialog makes the page under it inert (log 0009). The form and the timeline
have to be used at the same time, and in a narrow window they stand one over the other.

## Outcome

**The form is a part of the page of events at an address of its own**, `/events/add-event`, with the whole state of
that page beside it: the filter, the layout and the page of the list (log 0010). After a save the address names the
saved event as well, `after=<id>`, as that of the dialog does (log 0027).

**The page may be drawn again without touching the form.** A filter, another page, a correction and a deletion draw
the same form with the same `after`, so what the person has typed, chosen and been told is wrong stays as it is. Only
the answer to the form itself, and a form after another save, are drawn from what the server sends.

**A question comes before a page that is drawn without that form**, and before no other. `keepsEntry()` tells them
apart by the address alone, so an address that promises the form has to draw it: a dialog whose record is gone leads
back to the form with a message, and not to the page of a missing record.

**Nothing on the page interrupts a save.** A filter pressed in the meantime would take the answer away, and the form
would stay filled in and ready to be saved again.

**A dialog over the page says that the form is open**, `from=events-form` with the same `after`, so it is drawn under
the dialog and the way out leads back to it. Before the first save there is no `after`, which is why `from` says it
and not `after`.

**What the form says of the saved event is read from the archive each time**: where it is now, whether the filter
leaves it out and whether the marriage is still missing. A cookie would say what was true at the save.

## What follows

- Everything on the page of events that leads to that page or to a dialog over it has to carry the form on. It takes
  its address from `events-view.ts` or from the origin of the dialog, or the person is asked about what they typed.
- The persons and the types that an open form offers are those of the moment it was opened or last saved. Somebody
  added in another window is offered after the next save or a reload.
- A page that fails on the server cannot draw the form its address promises, so what was typed is lost with it.
- Without a script a filter loads the whole page and what was typed is gone, without a question.

## Turned down

- **A dialog that leaves the page usable.** A dialog that is not modal has neither the focus nor the reading order
  of a part of the page, and in a narrow window it would cover what the form is written from.
- **A question before a filter once a form came back with an error**, as the drawing has it. Nothing is lost by the
  filter, so there is nothing to ask about.
- **Keeping what is typed in the browser's storage.** It would hold names and dates of a family outside the archive.
