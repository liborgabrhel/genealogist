---
name: app-pages
description: |
  What a page of the app is made of, what it does when something fails, and how the theme and the fade work.

  Trigger for:
  - Adding or changing a page, its header, an item of the panel or an icon
  - Changing the theme, a fade or anything with a `view-transition-name`

  DO NOT trigger for:
  - A form or a dialog, which is `app-forms`
paths:
  - "app/actions/**/*.tsx"
  - "app/actions/public/**/*"
  - "app/middleware/**/*"
  - "app/ui/**/*.tsx"
  - "app/utils/theme.ts"
---

# Pages

- **A page** is a `Document` with a `Page`, whose `PageHeader` holds the one `PageTitle` and the
  `PageActions`. The page of one record has `Breadcrumbs` in its header instead, the title in a head of
  its own under it (`size="record"`) and its parts in `RecordCard`s.
- **The panel** beside it lists the parts of the archive that have a page: a new one is a `PanelItem` in
  `app/ui/app-panel/component.tsx`, and its number a query in `app/data/count-records.server.ts`.
- **An icon** is a component of its own, `app/ui/icon-*/`, or `app/ui/public/icon-*/` when an island
  draws it.
- **What went wrong**: a page for a record that is not there is `renderMissingRecord()`. A query that
  saves a form is `app-forms`. Any other error is left to `answerErrors()` in `app/middleware/`, which
  draws its page.
- **The theme** follows the system until `POST /theme` keeps a choice in the cookie
  `genealogist-theme`. `app/actions/document.tsx` writes it into the `color-scheme` meta and every
  colour property holds a value for each theme, so a component never asks which one it is in
  (`log 0002`).
- **A page fades into the next one**, and a theme into the other: with the script by `fadePage()` in
  `app/actions/public/`, without it by the rule in `app/actions/document.tsx`. `motion.css` has the
  look of both. Read `log 0007` before giving anything a `view-transition-name`.
