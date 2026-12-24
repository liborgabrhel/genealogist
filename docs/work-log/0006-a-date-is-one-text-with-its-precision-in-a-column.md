# 0006. A date is one text in the form, with its precision in a column

- Date: 2026-12-24
- Issues: #24

## Context

What a family knows of an event is often less than a day: a month, a year, _okolo 1868_, or eight years
at a school. `events.date` took a whole calendar day or nothing. The design has one field for all of it,
with buttons for the precision (15b, 15c).

## Outcome

**The text is all the form sends.** `9. 1940`, `okolo 1868`, `1938?` and `1940–1948` each say how exact
they are. The buttons only write the text, so nothing can contradict it, and without a script everything
can still be typed. What the app writes, it can read back.

**The database keeps the first day of what is known and its precision.** `date_precision` is `day`,
`month`, `year`, `around` or `unknown`; the year of an `unknown` date is an estimate that only sorts it.
An event with an end has the same pair in `end_date` and `end_date_precision`. Constraints hold a date to
its precision, so `1931-05-12` cannot be stored as a year.

**`Temporal` counts with dates, on the server only.** Node has it without a flag, Safari only since 27.3
of 14 December 2026. The browser reads the shape of the text and the server says whether the day exists.

## What follows

- No `end_date_precision` means no end. An end that is `unknown` without a date means that it is over
  and nobody knows when.
- The order of 15b, a bare year after the whole dates of that year, is made in JavaScript
  (`compareDateSpans`). A list that is read in pages needs it in SQL first.
- The columns and the modules know nothing of events: a photo takes the first pair, a residence both.
  `dateSpan` and the hint of `DateField` always take an end, so a form for a single date has to refuse one.
- Whether a death comes before a birth is for `isReversed` to say. `compareDateSpans` puts a bare year
  after the whole dates of that year, which is an order for a list and not in time.
- `Temporal` can go to the browser once the browser floor has it. The lint rule in `.oxlintrc.json`
  goes then.
- The browser goes on checking a form first (`log 0003`). A half-typed date is now sent as it stands and
  refused with its text, but a photo would still be uploaded only to learn that its name is missing.
- Rolling the migration back loses every date that is not whole, and every end.

## Turned down

- **A second field for the precision.** It could say _celé datum_ over a text with a year alone, and one
  of them would have to win.
- **The typed text in the database.** It would have to be read again for every sort and every age.
- **An earliest and a latest day.** They sort well, but _okolo 1868_ has no edges, and an estimate would
  look like a fact.
- **A column to sort by.** It would repeat what the two columns say and could disagree with them.
- **A package for dates.** `Temporal` does all that is needed.
