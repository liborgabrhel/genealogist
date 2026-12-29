---
name: app-persons
description: |
  The list of persons, the page of one, how a person is named and how one is chosen in a form.

  Trigger for:
  - Changing a list with a search, sorting and pages, or adding another
  - Changing the page of a person, or writing a person's name anywhere
  - Letting somebody choose a person in a form

  DO NOT trigger for:
  - Their events and dates, which are `app-events`
  - Their relationships, which are `app-relationships`
paths:
  - "app/actions/persons/**/*.{ts,tsx}"
  - "app/actions/photos/**/*.{ts,tsx}"
  - "app/data/{fitting-roles,person-*,persons}*.ts"
  - "app/ui/{pagination,person-*,search-field,sort-link}/**/*"
  - "app/ui/public/{person-*,search-input}/**/*"
  - "app/utils/person-role.ts"
  - "app/utils/public/{person-*,search-words}.ts"
---

# Persons

- **A list with a search, sorting and pages** keeps them in its address, and so does the form over it.
  One file reads and writes that part of the address (`app/actions/persons/persons-view.ts`), the query
  returns one page (`app/data/person-list.server.ts`), and the screen puts `SearchField`, `SortLink`,
  `Pagination` and `EmptyNotice` together. A person in any list is a `PersonName` and a `PersonState`
  (`log 0010`). The events of the archive are a second such list (`app-events`), and
  `app/utils/list-page.ts` cuts the page of both. The page of a record carries that part of the address
  on, so it leads back to the same place of the list.
- **The page of a person** is `/persons/:personId`, the only address of theirs: `hrefToPerson()` in
  `app/actions/persons/persons-view.ts` writes it. `findPersonProfile()` in
  `app/data/person-profile.server.ts` reads all it says, for the page itself and for the dialogs over it.
  Its parts are `person-head.tsx`, `person-timeline.tsx`, `person-relationships.tsx` and
  `person-facts.tsx`. What the archive does not have is a `MissingFact`, a word that leads to the form
  where it is filled in. A part of the page comes with its content and is never drawn empty (`log 0018`).
  The panel beside a tree is read by the same query and made of the same small parts, so a change to them
  changes it too (`app-tree`).
  The card of the relationships leads to their overview, `/persons/relationships/:personId`, the one place
  where a relationship is corrected and deleted: `relationships-page.tsx`, its address written by
  `hrefToRelationships()` (`log 0019`).
- **A person without a first name** is told by their role, _otec osoby Alois Malý_, wherever they have to
  be told from others. Nothing stores it: `findPersonRoles()` in `app/data/person-roles.server.ts` reads
  it, and the list of persons has it from `findPersonList()`. A list shows it as the `description` of a
  `PersonName`, a line of text as the third argument of `writePersonName()`. The last name is enough in
  a message, in the question before a change is lost, among somebody's parents and in the role of another
  person (`log 0011`).
- **A person is chosen** in a `PersonPicker`, `app/ui/public/person-picker/`, one or several, from what
  `findPersonChoices()` in `app/data/person-choices.server.ts` reads. A hidden `<select>` holds the choice
  and is the control when there is no script; a form hears of a new choice by its `change`. The picker
  knows no roles: a form gives it only those who fit, by `findFittingRoles()` in
  `app/data/fitting-roles.server.ts`, and as `omission` those who do not, with the sentence that says why
  (`log 0015`). A form that gives it other persons than the server drew waits for its `PICKER_READY_EVENT`.
- **A new person from the picker**: with `isNewOffered` the menu ends with the offer of one under the
  typed name. The picker writes nobody down: it sends `NEW_PERSON_EVENT`, and the form around has the
  fields, the `CorePersonFields` (`log 0017`).
- **Two pickers that share the persons** each get `elsewhere`: every other place of the form that has some of
  them, with the note the menu shows and the words that say where somebody has moved from. The island around
  them keeps all the choices. Whoever is chosen in one place leaves the other, which happens only with a script,
  so the action refuses somebody who is in both.
- **A search among names**, in the picker and in the list, is `app/utils/public/search-words.ts`
  (`log 0014`).
