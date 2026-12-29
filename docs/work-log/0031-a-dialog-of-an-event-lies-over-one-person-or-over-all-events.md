# 0031. A dialog of an event lies over one person or over all events, each with its own addresses

- Date: 2026-12-29
- Issues: #48, #145

## Context

An event was corrected and deleted only in `/persons/edit-event/:personId/:eventId` and
`/persons/delete-event/:personId/:eventId`, over the page of a person. The page of all events (15p) has no person to
name there, and an event that nobody is linked to has none at all. Such an event could not be deleted by anybody, so
log 0030 let nothing come back when nobody was left to show it.

The number of a page is `page` in the address of the events and of the persons alike (log 0010).

## Outcome

**The same dialogs have a second set of addresses**, `/events/edit-event/:eventId` and those beside it. Which page
lies under the dialog follows from the route, not from a parameter. `event-origin.tsx` alone knows both, and the form,
the question, the return and their messages ask it where they lead.

**A dialog about a person names the events by `from`.** Only _Přidat manželství_ after a corrected wedding needs it.
With `from=events` the parameters are of the events, and nothing of the list of persons is read from them, so `page`
is never taken for a page of the other list.

**An event that moves to another page of the events is not looked for.** The way out leads to the page the dialog was
opened from, the focus goes to the event that has its place now, and the message says where it is and leads there
(15z). `event` in the address names the event that gets the focus, also once the marriage of a corrected
wedding is saved.

**An event that had nobody comes back.** The page of all events shows it. One whose persons are all gone is refused as
before: with them it would come back as something it never was.

## What follows

- What else the address of the events holds, such as a filter, belongs to `EventListView`. Every way back carries it
  then, because all of them write it by `toEventsParams()`.
- The page an event is on is counted when the message is written. Another window can move it before the link in the
  message is pressed, and then the page opens without the focus on it.

## Turned down

- **One address with the person as a parameter that may be missing.** The path of a dialog is what the focus finds its
  link by, and the panel marks the part of the archive by it.
- **Leading to the page the event has moved to.** Whoever corrects one event after another would lose their place with
  every date.
