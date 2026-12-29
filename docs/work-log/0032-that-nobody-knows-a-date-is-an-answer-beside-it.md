# 0032. That nobody knows a date is an answer beside it, and any date ends it

- Date: 2026-12-29
- Issues: #48, #146

## Context

A date says how much of it is known (log 0006), so `1938?` and an event without any date both have the precision
`unknown`. Neither says whether somebody has looked: an event nobody got to yet and one whose date is lost for good
look the same, and a list of what is left to look for would never get shorter.

## Outcome

**`events.is_left_undated` remembers the answer.** It is a yes or no beside the date, and the date stays as it is, an
estimate included. An event with the answer is no warning on a timeline, that of its person included (15r). A birth or a death at the
head of that page still says _datum neznámé_, because there it is a fact about the person that is missing.

**To be looked for is a date no side of which is known**, `isDateUnknown()`. A year, _okolo_ and a span known by one
side are something the archive knows, so nobody is asked about them.

**A date that is filled in ends the answer.** Whatever writes the date of an event writes `endAnswerByDate()` with it,
the form of a person too, and a constraint of the table refuses both together. Somebody who later takes the date away
is asked again.

**It is saved at once and taken back by the same button on the card**, also after a year. Nothing is lost by it, so
there is no question before it and nothing of it among the kept changes (log 0012).

## What follows

- A new way to write the date of an event has to write `endAnswerByDate()` too, or the database refuses the date of an
  event that was left undated.
- An event deleted and brought back keeps the answer, because its whole row is kept.

## Turned down

- **Another precision, such as _not known for good_.** The precision says what is known of the date. Whether it is to
  be looked for is another question, and every place that reads a precision would have to learn it.
- **Taking a known year for missing because the day is not known.** Most of an old archive has only years, and the
  warning would be on everything.
