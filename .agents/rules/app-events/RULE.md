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
  - "app/data/{date-columns,event-*,events,life-events,person-events,person-lives}*.ts"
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
  (`log 0009`).
