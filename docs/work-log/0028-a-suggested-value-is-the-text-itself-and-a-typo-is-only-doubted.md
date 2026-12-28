# 0028. A suggested value is the text itself, and a typo is only doubted

- Date: 2026-12-28
- Issues: #33, #134

## Context

The type of an event is a word somebody writes, and so will be the nationality, the ethnicity and the religion
(#51). The list of the browser offered the types there are, without a word on which is used, and a letter left out
made another type that nobody noticed.

## Outcome

**The text is the value** (02m). A person is chosen from those there are and the text is only a search (log 0014).
Here whatever is written stays, and the field only says that it is new. Nothing has to be created first, and a form
without a script sends the same.

**A value that differs in case, in accents or in the space around it is the same one.** The field writes it as the
archive has it once the focus leaves, and the server does the same when it saves.

**A likely typo is told by two numbers** (02n): how many letters differ, one, or two from eight letters on, and how
often the other value is used, ten times as often at least. A value the archive has is a typo only when it is used
twice at most. The rule is in `app/utils/public/suggestions.ts`, with nothing of an event in it.

**It never stops a save.** The archive only guesses, and an unusual word can be right. The sentence stands in place of
the hint, already while somebody types, so that no field moves when the focus leaves.

## What follows

- Another field gives `SuggestionField` its values, sorted by the server, and its `words`. The ones for #51 are
  drawn in 02n.
- The values come with the page. That suits dozens of them, not the hundreds that persons are.
- A small archive doubts nothing, because nothing in it is used ten times.
- A type somebody made and no event has any more is not offered, and the field takes its name for a new one. The save
  finds the type there is, so nothing is made twice.
- A typo that is saved already is put right in the lists of values (#76), not here.

## Turned down

- **A choice with a button for a new value**, as for a person. It asks for a confirmation of every new word.
- **A question before a likely typo is saved.** It would stop a register being copied for a guess.
- **`datalist` with the counts in its labels.** Each browser draws the labels in its own way, and nothing in it can
  mark a likely typo or keep the menu apart from a new value.
