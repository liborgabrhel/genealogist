# 0014. A person is chosen in a list the browser searches, over a select that keeps the choice

- Date: 2026-12-25
- Later: 0017
- Issues: #29

## Context

The form for a photo offered all persons in a multiple `<select>`, by name only, so nobody could tell
two people of the same name apart. The connecting of two persons (#30), the form of an event (#33), the
creating of a person while choosing one (#36) and the upload of several photos (#44) need the same
choice, and one of them sits in a dialog.

## Outcome

**One component, `PersonPicker`, chooses one person or several.** It is a field with a menu under it, and
those who are chosen stand below in the same row as in the menu: the name, the years, the place of birth
and the number of children (12c, 12t to 12v). A row never says that somebody has no children, only how
many the archive has.

**A hidden `<select>` holds the truth.** Without a script it is the control itself, with all that tells
people apart in the text of each option. With a script the picker only marks its options, so the form is
sent, compared by `DialogGuard` and filled in again by the browser as any other.

**The browser searches among everybody.** The page carries what `findPersonChoices()` reads, about 120 kB
for 248 persons, half of it the options of the select. The words are matched as in the list of persons,
by `hasWords()` in `app/utils/public/search-words.ts`, and the menu draws the first fifty.

**A name nobody was chosen by stops the form.** Sent, the text would be lost without a word.

**A role leaves out only what would be an error.** `findFittingRoles()` says what everybody else can still
become to a person. It drops the person, what the two are to each other already and what would close a
circle (14c). Siblings by a shared parent count as such already, and so does a partner of any kind: a
marriage that ended is a change of the relationship, not another one. The picker knows no roles: it is
given other persons, and lets go of a chosen one who is not among them.

## What follows

- The page grows by about half a kilobyte with each person. An archive of thousands would be a reason to
  ask the server instead; the menu and the select would stay.
- The menu is in the top layer, because the body of a dialog would cut it off. It hangs from the field by
  anchor positioning, and a script chooses its side when it opens and when the keyboard of a phone takes
  a part of the window.
- Nothing in the app chooses one person yet, and nothing calls `findFittingRoles()`. #30 is the first,
  and it adds to the menu the sentence about whom a role leaves out (12c), which has no words yet.
- When the browser allows a script that then does not load, the field does not work and the select stays
  hidden, as with the calendar of a `DateField`. Showing the select until the script runs would move the
  form at each visit.
- The picker tells nobody around it what was chosen. A form that has to know (#30) will need the
  picker to send the `change` of the select, which it does not do yet.
- With nobody to offer the field does not open. A form says that in its own words, as the one for a photo
  does.
- #36 adds its offer to the menu where nobody is found, and has the typed text at hand.

## Turned down

- **A dialog with filters**, as 12c first drew it. In #30 it would lie over another dialog, and its
  filters by sex, year and children would hide somebody whose record is incomplete.
- **A checkbox for each person.** It works without a script, but the keyboard would pass 248 stops.
- **Questions to the server while typing.** They need an address, a state of waiting and an answer for
  when it fails, to save a page of an app that runs beside its database.
- **Chosen persons as chips with a name.** Two of the same name would again look the same.
- **Leaving out who is unlikely in a role**, such as a parent younger than the child. A wrong date would
  hide the right person; 14c warns instead.
