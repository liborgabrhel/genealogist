# Work log

A dated log of what the work settled on, and why. One entry per thing worth knowing later: an
architecture or data-model shape, a tool chosen over another, or a proposal dropped for a reason
that will come up again. The code and the topic documents say how things are. An entry says how
they got that way and what was turned down.

**An entry is context, not a rule.** It records the best answer at the time it was written. Read
the entries about an area before changing it, so that a change of direction is deliberate. Then
change direction when it is better, and log it.

UX, layout and visuals are worked out in the design canvas. An entry names what the design decided
and the screen that draws it (`12a`); it does not restate the drawing.

Agents write entries with the `/log-work` skill.

## Format

Start from [`_template.md`](_template.md). An entry is `NNNN-kebab-title.md`, numbered in order and
never renumbered. The title says what was settled, not the topic.

- **Date** is the day the work settled on it, not the day the file was written.
- **Later** names the entry that changed direction since. Adding it is the only edit an old entry
  needs. Its text stays as history; fixing a fact or a broken link is fine.

Code comments cite an entry by its number (`log 0001`).

## Index

| # | Entry | Date | Later |
| --- | --- | --- | --- |
| [0001](0001-remix-3-on-node-sqlite.md) | The app runs on Remix 3 and `node:sqlite` | 2026-12-24 | |
| [0002](0002-the-theme-is-a-cookie-the-server-reads.md) | The theme is a cookie the server reads | 2026-12-24 | |
| [0003](0003-the-browser-checks-a-form-first.md) | The browser checks a form first, and the button keeps it from being sent twice | 2026-12-24 | [0013](0013-a-form-carries-a-key-and-a-second-one-gets-the-first-answer.md) |
| [0004](0004-a-message-is-a-cookie-timed-by-css.md) | A message is a cookie the next page clears, and CSS times it | 2026-12-24 | |
| [0006](0006-a-date-is-one-text-with-its-precision-in-a-column.md) | A date is one text in the form, with its precision in a column | 2026-12-24 | |
| [0007](0007-one-fade-for-pages-and-themes-started-in-two-ways.md) | One fade for pages and themes, started in two ways | 2026-12-24 | |
| [0008](0008-a-birth-is-known-by-a-key-and-whose-it-is-by-a-role.md) | A birth is known by the key of its type, and whose it is by a role | 2026-12-25 | [0029](0029-a-correction-of-an-event-decides-nothing-nobody-has-said.md) |
| [0009](0009-a-dialog-is-a-page-and-a-birth-a-field.md) | A dialog is a page, and a birth is a field that writes an event | 2026-12-25 | [0018](0018-a-person-has-one-page-and-a-dialog-goes-back-where-it-was-opened.md), [0029](0029-a-correction-of-an-event-decides-nothing-nobody-has-said.md) |
| [0010](0010-the-state-of-a-list-is-in-its-address.md) | The state of a list is in its address, and JavaScript finds and sorts | 2026-12-25 | [0018](0018-a-person-has-one-page-and-a-dialog-goes-back-where-it-was-opened.md) |
| [0011](0011-a-relationship-is-two-rows-the-database-keeps-together.md) | A relationship is two rows the database keeps together, and its type is a column | 2026-12-25 | [0020](0020-the-kind-of-a-sibling-is-told-from-the-parents-and-never-stored.md) |
| [0012](0012-what-is-deleted-is-kept-for-an-hour.md) | What is deleted is gone at once and kept beside the archive for an hour | 2026-12-25 | [0019](0019-a-relationship-is-corrected-in-an-overview-and-comes-back-only-where-it-fits.md), [0030](0030-an-event-comes-back-to-everybody-or-to-nobody.md) |
| [0013](0013-a-form-carries-a-key-and-a-second-one-gets-the-first-answer.md) | A form carries a key, and a second one gets the first answer | 2026-12-25 | |
| [0014](0014-a-person-is-chosen-in-a-list-the-browser-searches.md) | A person is chosen in a list the browser searches, over a select that keeps the choice | 2026-12-25 | [0017](0017-a-new-relative-is-saved-with-the-relationship.md) |
| [0015](0015-a-relationship-is-asked-for-as-a-role-and-checked-twice.md) | A relationship is asked for as a role, and whether it fits is checked twice | 2026-12-25 | [0016](0016-a-warning-is-confirmed-by-what-it-says.md), [0017](0017-a-new-relative-is-saved-with-the-relationship.md), [0018](0018-a-person-has-one-page-and-a-dialog-goes-back-where-it-was-opened.md), [0019](0019-a-relationship-is-corrected-in-an-overview-and-comes-back-only-where-it-fits.md), [0020](0020-the-kind-of-a-sibling-is-told-from-the-parents-and-never-stored.md) |
| [0016](0016-a-warning-is-confirmed-by-what-it-says.md) | An impossible relationship is refused with its reason, and an unlikely one is confirmed by what the warning says | 2026-12-25 | [0017](0017-a-new-relative-is-saved-with-the-relationship.md), [0019](0019-a-relationship-is-corrected-in-an-overview-and-comes-back-only-where-it-fits.md) |
| [0017](0017-a-new-relative-is-saved-with-the-relationship.md) | A new relative is written in the form of the relationship and saved with it | 2026-12-26 | [0025](0025-an-empty-place-carries-the-role-and-the-tree-in-the-address.md) |
| [0018](0018-a-person-has-one-page-and-a-dialog-goes-back-where-it-was-opened.md) | A person has one page, and a dialog goes back where it was opened | 2026-12-26 | [0019](0019-a-relationship-is-corrected-in-an-overview-and-comes-back-only-where-it-fits.md), [0020](0020-the-kind-of-a-sibling-is-told-from-the-parents-and-never-stored.md), [0023](0023-the-panel-changes-with-the-anchor-and-its-dialogs-lead-back-to-the-tree.md), [0031](0031-a-dialog-of-an-event-lies-over-one-person-or-over-all-events.md) |
| [0019](0019-a-relationship-is-corrected-in-an-overview-and-comes-back-only-where-it-fits.md) | A relationship is corrected in an overview of its own, and comes back only where it still fits | 2026-12-26 | [0020](0020-the-kind-of-a-sibling-is-told-from-the-parents-and-never-stored.md) |
| [0020](0020-the-kind-of-a-sibling-is-told-from-the-parents-and-never-stored.md) | The kind of a sibling is told from the parents, and never stored | 2026-12-26 | |
| [0021](0021-a-rule-loads-with-the-files-it-is-about.md) | A rule loads with the files it is about, and how a part of the app works is such a rule | 2026-12-26 | |
| [0022](0022-a-tree-is-read-in-two-steps-and-a-node-is-a-place.md) | A tree is read in two steps, and a node is a place in it, not a person | 2026-12-26 | [0026](0026-a-tree-is-as-large-as-its-address-says-and-its-canvas-as-high-as-the-window.md) |
| [0023](0023-the-panel-changes-with-the-anchor-and-its-dialogs-lead-back-to-the-tree.md) | The panel beside a tree changes with the anchor, and its dialogs lead back to the tree | 2026-12-26 | [0025](0025-an-empty-place-carries-the-role-and-the-tree-in-the-address.md) |
| [0024](0024-a-tree-is-zoomed-in-a-canvas-that-keeps-its-height.md) | A tree is zoomed in a canvas that keeps its height, and the wheel stays with the page | 2026-12-26 | [0026](0026-a-tree-is-as-large-as-its-address-says-and-its-canvas-as-high-as-the-window.md) |
| [0025](0025-an-empty-place-carries-the-role-and-the-tree-in-the-address.md) | An empty place in a tree carries the role and the tree in the address | 2026-12-28 | |
| [0026](0026-a-tree-is-as-large-as-its-address-says-and-its-canvas-as-high-as-the-window.md) | A tree is as large as its address says, and its canvas is not higher than the window | 2026-12-28 | |
| [0027](0027-the-form-of-an-event-stays-open-and-its-address-names-the-last-one.md) | The form of an event stays open, and its address names the last one | 2026-12-28 | [0033](0033-a-form-beside-a-page-is-a-part-of-it-and-the-page-keeps-what-is-typed.md) |
| [0028](0028-a-suggested-value-is-the-text-itself-and-a-typo-is-only-doubted.md) | A suggested value is the text itself, and a typo is only doubted | 2026-12-28 | |
| [0029](0029-a-correction-of-an-event-decides-nothing-nobody-has-said.md) | A correction of an event decides nothing that nobody has said | 2026-12-28 | |
| [0030](0030-an-event-comes-back-to-everybody-or-to-nobody.md) | An event is deleted for everybody and comes back to everybody or to nobody | 2026-12-28 | [0031](0031-a-dialog-of-an-event-lies-over-one-person-or-over-all-events.md) |
| [0031](0031-a-dialog-of-an-event-lies-over-one-person-or-over-all-events.md) | A dialog of an event lies over one person or over all events, each with its own addresses | 2026-12-29 | |
| [0032](0032-that-nobody-knows-a-date-is-an-answer-beside-it.md) | That nobody knows a date is an answer beside it, and any date ends it | 2026-12-29 | |
| [0033](0033-a-form-beside-a-page-is-a-part-of-it-and-the-page-keeps-what-is-typed.md) | A form beside a page is a part of it, and the page keeps what is typed | 2026-12-29 | |
