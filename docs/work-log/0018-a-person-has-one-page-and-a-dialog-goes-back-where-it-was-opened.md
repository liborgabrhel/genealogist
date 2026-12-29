# 0018. A person has one page, and a dialog goes back where it was opened

- Date: 2026-12-26
- Later: 0019, 0020, 0023, 0031
- Issues: #32

## Context

A person was a row of the list and a form over it. Events other than the birth and the death, and all
relationships but the parents, were stored and shown nowhere. Three dialogs lay over the list, whatever
they were opened from, and an unused route drew the detail of a person under the tree they were found in.

The drawing of the page (13a) had only a person about whom everything is known, and tabs for photos,
documents and sources that the app does not have yet.

## Outcome

**The page of a person is `/persons/:personId`, whichever way it is reached.** The state of the list goes
with it in the address (log 0010), and so it does to a relative and into the forms, so the page leads back
to the same search, order and page of the list.

**A dialog about a person lies over their page.** That is what an address without anything more says. One
opened elsewhere says so by `from`: `from=list` is _Přidat vztah_ pressed in the list, `from=form` the
question before a deletion asked in the form. `dialog-origin.ts` alone reads and writes it. The form in
the dialog is sent to an address with it too, so a form that comes back refused still knows its way out.

**After a deletion the app shows the list**, because the page is gone.

**The focus goes back to the link that was pressed.** Several links of the page lead to one form: every
missing fact and the button. The browser remembers which one was last pressed for each address, for the
page that comes after the dialog is a new one. `pressed-link.ts` knows a link by its text, or by
`data-opener` where the text may change with what is filled in. When the link is gone, the first one to the
same address has the focus: the button that is always there. With no link at all it is another page, which
starts at its top.

**An event nobody has said whose it is says so**, _zařazení neuvedeno_, and names the others linked to it.
It does not say that nobody is known: another person may have it for their own. An event of somebody else
is on the timeline as _související_, and says whose it is.

**The age at an event stops at the death.** An event certain to come after it, as a funeral, has none, and
neither has one certain to come before the birth. When nobody knows the year of a death, only the person's
own events have an age. How old a living person is today is said nowhere: _Žijící_ may be a mark nobody has
taken off, and an age would make a fact of it (log 0008).

**Siblings known only from the parents are a number.** No relationship of theirs is written down, so none
could be opened or removed. A sibling written down has a row like everybody else.

**What is missing is a word that leads where it is filled in**, `MissingFact`, and is said once: small
facts together in the last row of _Údaje_. A profession is never told as missing, because no form can
write one yet.

## What follows

- Parts of the page come with their content: photos (#45), sources (#59), completeness (#60), history
  (#61), documents (#65). There are no tabs until there is something to switch between.
- The page of a tree adds its own value to `from` when it opens the same dialogs (#39, #40).
- The form of an event (#33) and the correction of one (#34) are opened from the timeline, which has no
  link of its own to them yet.
- The rows of _Vztahy_ lead to the relative. Where a relationship is corrected or removed is for #37.
- A related event stays when the person whose it is is deleted, and then its row names nobody. Whose it is
  can be written again with #34.
- Links to the same address that also say the same cannot be told apart. No page has such ones now.

## Turned down

- **The address under the tree.** One person would have as many addresses as there are trees they are in.
- **The way back from the browser's history.** The page would not know it without a script, and a page
  opened from a saved address has none.
- **The state of the list in a cookie.** Two windows would share it (log 0010).
- **An empty tab for each part that is planned.** It would promise what the app does not have.
- **The names of the derived siblings.** They would look like relationships that can be edited. Their
  number leads to the page of the shared parent, where they are the children.
