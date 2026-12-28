---
name: app-events
description: |
  What a date may say and what turns it from a text into columns, and how a birth and a death are told from other events.

  Trigger for:
  - Reading, writing, sorting or showing a date of the archive
  - Reading or saving an event, a birth, a death or the state of a person

  DO NOT trigger for:
  - Moments the app writes by itself, such as when a row was created
paths:
  - "app/actions/persons/**/*.{ts,tsx}"
  - "app/data/{date-columns,event-*,events,life-events,new-event,person-events,person-lives}*.ts"
  - "app/ui/public/date-field/**/*"
  - "app/utils/{date-bounds,describe-date,form-date,partial-date}.ts"
  - "app/utils/public/{date-text,life-years}.ts"
---

# Events and their dates

- **A date** may say less than a day, or be a span, and is one text in a form, a `DateField` that
  `dateSpan` in `app/utils/form-date.ts` parses. `app/utils/public/date-text.ts` reads and writes it,
  `app/utils/partial-date.ts` sorts by it and counts an age, `app/data/date-columns.ts` turns it into
  columns. Where a doubt has to be said in a word, `describeDate()` in `app/utils/describe-date.ts` says
  it, also for a screen reader, which skips a question mark. `Temporal` stays out of `public/`, because
  not every browser has it (`log 0006`).
- **An event** has a type, and the app tells a birth from other events by the type's `key`, never by its
  name. The link to a person says in `role` whether the event is their `own` or only `related` to them.
  Their birth, death and state come from `findLives()` in `app/data/person-lives.server.ts`, and no
  screen that shows them reads them another way (`log 0008`).
- **The form of a person** writes the birth and the death as fields, so it reads the whole events with
  `findLifeEvents()` and saves them with `saveLifeEvent()`, both in `app/data/life-events.server.ts`
  (`log 0009`). Any other event can only be chosen there from those that exist.
- **A new event** is written in its own dialog, `/persons/add-event/:personId`, by `createEvent()` in
  `app/data/new-event.server.ts`, which also takes _Žijící_ from everybody whose death it is. Two fields of
  the form say whose it is and who is only related to it, and nobody is in both. `checkNewEvent()` in
  `app/actions/persons/` asks the same of everybody whose event it is, in the transaction that saves it: no
  second own birth or death, and no death certain to come before the birth. Its type is a `SuggestionField`
  (`app-forms`) of what `listEventTypeSuggestions()` in `app/data/event-types.server.ts` reads.
- **What the form of an event opens with** is in its address, which only `event-preset.ts` reads and writes.
  After a save it names the saved event, and the type and the place are read from that one (`log 0027`).
  Before the first one it may name a type by its `key` and another person whose event it is.
- **A wedding and a marriage** lead to each other and never save one another. `describeSavedEvent()` offers
  the marriage of the two whose wedding was saved, unless they are partners of any kind already, former ones
  too, and `describeSaved()` the wedding of a marriage that has none (15f, 14m).
