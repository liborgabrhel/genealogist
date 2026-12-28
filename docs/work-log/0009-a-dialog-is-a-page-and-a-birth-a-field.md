# 0009. A dialog is a page, and a birth is a field that writes an event

- Date: 2026-12-25
- Later: 0018, 0029
- Issues: #26

## Context

A person could be added and never corrected, and their birth was an event typed by hand. The design
draws one form for both, in a dialog over the list, with the birth and the death as fields (12b,
12f–12j). Every form has to work without a script, and only a script can make a `<dialog>` modal.

A birth stays an event (`log 0008`), so it may be somebody else's too, as that of twins, or hold a
name, a note and other persons that the form does not show.

## Outcome

**A dialog has an address and the server draws it open over its page**, with the rest `inert`. The
island `DialogGuard` then calls `showModal()`. **There is one way out, the link to the page below.**
Escape and a press beside the dialog press it, and so the question before a change is lost has one
place too: the `navigate` event, which Back goes through as well.

**Of the birth and the death the form writes what was changed since it was opened**, compared with the
values that came with it. Another window may have corrected the rest. An empty field and _neznámé_ are
two things: only the first says that nothing is recorded.

| Birth or death in the form | What is written |
| --- | --- |
| a date or a place where there was no event | a new event of the person's own |
| changed | the event, for everybody whose it is |
| both emptied, somebody else's too | only the link of this person goes |
| both emptied, with a name, a note or a related person | the event stays, at an unknown date |
| both emptied, nothing else in it | the event is deleted |
| _Žijící_ on, over a death the form has shown | the event is deleted with all that is in it; only the link, when it is or may be somebody else's too |

**A death certain to come before the birth is refused**, also for the others whose event is changed. An
estimate never is.

**The sex is `male`, `female` or NULL**, held by a `CHECK`. NULL says that the archive does not have it.
The migration recognises the usual words and puts any other text at the end of the person's note.

## What follows

- A birth or a death whose role is NULL is not in the form, and typing it again makes a second event.
  Its role can be written only with #34, whose form has to refuse a death before a birth as well, and so
  does that of #33.
- The other fields of a person are written whole, so of two windows with one person the later one wins.
- A death written while the form of a living person was open stays, and they are deceased. The form sends
  the id of the death its warning names, and takes away no other.
- `runTransaction()` takes the lock for writing first, because this save reads before it writes and SQLite
  would refuse it at once while another program writes.
- A death taken from a person cannot be given back in the app until #34.
- **The browser lets a page refuse Back once for each thing the person does in it**, so two quick presses
  leave without the question. Without a script nothing asks.
- After the dialog the focus goes to the link that leads to its address. Once a row of the list has more
  of those (#27), the browser has to remember which one was pressed.
- Rolling the migration back writes `muž` and `žena`. The texts from before do not come back, and the
  lines in the notes stay.

## Turned down

- **A dialog drawn by a script over the list.** Its form would have no address and would not work
  without one.
- **A question on each way out.** Back and a link of the browser's own would be left without it.
- **Emptying a shared birth for everybody.** Correcting a date is about the event; emptying it here is
  about this person.
- **A question before a death is deleted.** The form says so in a sentence as soon as _Žijící_ is on, and
  nothing happens before it is saved (12g).
- **A third value for a sex that is not stated.** It would be a second way of writing NULL.
