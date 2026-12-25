# 0010. The state of a list is in its address, and JavaScript finds and sorts

- Date: 2026-12-25
- Issues: #27

## Context

The list of persons got a search, sorting and pages (12k). The form of a person is a dialog over that
list with an address of its own (`log 0009`), so opening one, closing it and saving it are three pages,
and each of them has to draw the same list.

SQLite sorts by bytes and folds case only in ASCII. It would put _Čapek_ after _Zeman_ and _Chalupa_
before _Hájek_, and it would not find _Novotná_ by `novotna`. The years of a person are not in a column
either: they come from their events through `findLives()` (`log 0008`).

## Outcome

**What a list is searched for, sorted by and its page are in the address**, as `search`, `sort`, `order`
and `page`. A default is left out, and what makes no sense is read as the default.

**The address of a form carries the state of the list under it**:
`/persons/edit-person/<id>?search=novot&page=2`. The link that closes the form, the address it is sent to
and the redirect after a save all keep it, so it works without a script, after a reload and with Back.

**The database hands over all the persons and JavaScript finds, sorts and cuts out the page**, with
`foldText()` and `Intl.Collator("cs")`. The large archive of the fake app, 248 persons, is answered in
about 15 ms.

## What follows

- `readPersonsView()` and `toSearchParams()` in `app/actions/persons/persons-view.ts` are the only place
  that knows the names in the address. A filter (#50, #60) is a field there, and a change of anything but
  the page starts on the first one.
- The time grows with the number of persons, because their lives are read for all of them. An archive of
  thousands is the reason to revisit this: a column with the folded name and one with a key to sort by.
- An unknown year of birth is last in both directions, so turning the order round is not reversing the
  rows.
- The focus returns to the link with the path of the form that was closed, whatever its search. When the
  saved person is no longer on the page, it goes to the heading.
- **The search follows the typing** after a pause of 300 ms, through the same form that Enter and the
  magnifier send, so without a script nothing is missing. Each search replaces the step in the history:
  Back leaves the list instead of returning the letters before.
- A page that changes in place leaves in a field what was typed there. `SearchInput` writes the address
  into it after every change that is not its own search, such as Back or the link that gives the search up.

## Turned down

- **The state in a cookie or in the session.** Two windows would share one list, and a link to a search
  could not be kept.
- **`q` for the search**, as the canvas first drew it. The names in this repository are whole words.
- **A collation and a function registered in SQLite.** `node:sqlite` has no way to add a collation.
