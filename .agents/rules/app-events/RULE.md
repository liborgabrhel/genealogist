---
name: app-events
description: |
  What a date may say and what turns it from a text into columns, how a birth and a death are told from other events, and the page of all events.

  Trigger for:
  - Reading, writing, sorting or showing a date of the archive
  - Reading or saving an event, a birth, a death or the state of a person

  DO NOT trigger for:
  - Moments the app writes by itself, such as when a row was created
paths:
  - "app/actions/events/**/*.{ts,tsx}"
  - "app/actions/persons/**/*.{ts,tsx}"
  - "app/data/{archive-events,date-columns,event-*,events,life-events,new-event,person-events,person-lives,undated-events}*.ts"
  - "app/ui/public/date-field/**/*"
  - "app/ui/public/{changes-in-place.ts,live-filter/**/*}"
  - "app/ui/timeline*/**/*"
  - "app/utils/{date-bounds,describe-date,form-date,partial-date,year-range}.ts"
  - "app/utils/public/{date-text,life-years}.ts"
---

# Events and their dates

- **A date** may say less than a day, or be a span, and is one text in a form, a `DateField` that
  `dateSpan` in `app/utils/form-date.ts` parses. `app/utils/public/date-text.ts` reads and writes it,
  `app/utils/partial-date.ts` sorts by it and counts an age, `app/data/date-columns.ts` turns it into
  columns. Where a doubt has to be said in a word, `describeDate()` in `app/utils/describe-date.ts` says
  it, also for a screen reader, which skips a question mark. `Temporal` stays out of `public/`, because
  not every browser has it (`log 0006`).
- **A date nobody knows** is one with no side known, `isDateUnknown()`, an estimate included. On `/events` its
  card asks for it with `DateActions`, and `answerForDate()` in `app/data/undated-events.server.ts` remembers in
  `is_left_undated` that it is not to be looked for. Whatever writes the date of an event writes
  `endAnswerByDate()` too, because the database refuses the answer beside a known date (15r, `log 0032`).
- **An event** has a type, and the app tells a birth from other events by the type's `key`, never by its
  name. The link to a person says in `role` whether the event is their `own` or only `related` to them.
  Their birth, death and state come from `findLives()` in `app/data/person-lives.server.ts`, and no
  screen that shows them reads them another way (`log 0008`).
- **The events of the whole archive** are on `/events`, a page of 50 at a time in the order they happened,
  those without a year at the end. `findEventList()` in `app/data/event-list.server.ts` reads them all and
  the persons only of the page. `app/actions/events/events-view.ts` alone reads and writes its address, whose
  filter, layout and order every dialog, message and way back carries on. A card
  names everybody by what they are to the event and is no link itself, because each name is one (15p, 15q).
- **They are narrowed down** by a type, a range of years and to the dates to look for, `EventFilter` in
  `app/data/event-filter.ts`, which also counts what each choice would find. `reachesInto()` in
  `app/utils/year-range.ts` says whether a date is in a range: an estimate counts, and what has no year is in
  none, so the page says how many such events there are (15s, 15t). `LiveFilter` in `app/ui/public/` sends the
  form at once when something is chosen. An event the filter leaves out after a correction or a return is not on
  the page, and `describeEventPage()` says so.
- **The list** beside the timeline, `layout=list`, has the same events, one on a row that leads to its form
  (15v). Only the list can be sorted, by `sortEvents()` in `app/data/event-order.ts`: what has no year or no
  place is last in both directions, and the timeline is always from the oldest.
- **A timeline**, there and on the page of a person, is a `Timeline` of `TimelineEntry`s, each with its
  `TimelineDate`, `TimelineTexts` and `TimelineTitle`, and `TimelineActions` for what can be done with it at
  once, all in `app/ui/`. The shape of the point says whose the event is and its colour that the date is not
  certain, and both are said in a word too.
- **The form of a person** writes the birth and the death as fields, so it reads the whole events with
  `findLifeEvents()` and saves them with `saveLifeEvent()`, both in `app/data/life-events.server.ts`
  (`log 0009`). Any other event can only be chosen there from those that exist.
- **A new event** is written in a dialog, `/persons/add-event/:personId`, or beside the events of the archive,
  `/events/add-event`, by `createEvent()` in `app/data/new-event.server.ts`, which also takes _Žijící_ from everybody whose death it is. Two fields of
  the form say whose it is and who is only related to it, and nobody is in both. `checkEvent()` in
  `app/actions/persons/` asks the same of everybody whose event it is, in the transaction that saves it: no
  second own birth or death, and no death certain to come before the birth. Its type is a `SuggestionField`
  (`app-forms`) of what `listEventTypeSuggestions()` in `app/data/event-types.server.ts` reads.
- **A dialog about an event** lies over the page of a person, `/persons/edit-event/:personId/:eventId`, or over
  that of all events, `/events/edit-event/:eventId`. Deleting and bringing back have a pair of addresses too.
  `event-origin.tsx` reads which of the two it is, `from=events-form` when a new event is being written there,
  and writes every way out, to the same page of the events. When the event has moved to another page of them,
  `describeEventPage()` says to which (15z, `log 0031`).
- **The form beside the events** stays open after a save, which the entry of `EventsView` says together with the
  event saved last (15w, `log 0033`). Whatever leads from that page back to it or to a dialog over it takes its
  address from `events-view.ts` or from the origin, so that it carries the form on and nothing typed is lost.
  A dialog over it whose record is gone answers with `keepOpenEntry()`.
  `event-entry.ts` reads what it says of the saved event anew on every page. The first event of an archive is
  written there too.
- **An event is corrected** in a dialog, from its `TimelineEditLink`. `EventFields` are the fields of every form
  of an event. `findEvent()` in `app/data/event-record.server.ts` reads the whole event, `correctEvent()` in
  `app/data/event-correction.server.ts` writes it and touches only the links that differ, and `checkEvent()`
  leaves the event itself out. A date that nobody has touched is not judged again while the type stays
  (`log 0029`).
- **Whoever nobody has placed**, a link without a role, is asked about by name in the form (15k), and stays as
  they are until somebody places them or takes them away. The archive never guesses it.
- **A death takes _Žijící_ away and its loss does not give it back**, because the archive does not know whether
  the person had it before. `describeLostDeaths()` says so of everybody `findWithoutDeath()` finds.
- **An event is deleted** from that form, after a question over the same page. It leaves the timelines of
  everybody it is linked to, so the question names them all (15m). How it comes back is in `app-kept-changes`.
- **What the form of an event opens with** is in its address, which only `event-preset.ts` reads and writes.
  After a save it names the saved event, and the type and the place are read from that one (`log 0027`).
  Before the first one it may name a type by its `key` and another person whose event it is.
- **A wedding and a marriage** lead to each other and never save one another. `describeSavedEvent()` offers
  the marriage of the two whose wedding was saved, unless they are partners of any kind already, former ones
  too, and `describeSaved()` the wedding of a marriage that has none (15f, 14m). A correction offers it only
  when it has changed the type or whose the event is.
