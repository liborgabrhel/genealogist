# 0007. One fade for pages and themes, started in two ways

- Date: 2026-12-24
- Issues: #87

## Context

A page and a theme changed in a single frame. The issue expected that a link and the form of the theme
load a whole page, so that `@view-transition` in CSS would cover both. With the script they do not:
Remix fetches the page and draws it over the old one, and the document stays the same. The browser fades
by that rule only when it loads a page by itself, which is the app without a script.

## Outcome

The picture of the whole old page fades into the new one where it stands. That is a page and a theme
alike, by a link, a form, Back and Forward.

- **With the script** `fadePage()` wraps the moment in which `run()` draws the page
  (`app/actions/public/fade-page.ts`), through the `commit` of `defaultResolveFrame`.
- **Without it** `@view-transition` in the head does (`app/actions/document.tsx`).
- `app/actions/public/styles/motion.css` has the look of both.

The design gives the look and the lengths, 150 ms for a page and 300 ms for a theme (10d, 01h). A page
that keeps its address, such as a form with its errors, comes at once, and so does everything when the
system asks for less motion or the browser cannot fade.

## What follows

- **The panel stands still because it is the same on both pages**, not because it has a name. A
  `view-transition-name` on a part of the page needs care: the part moves from its old place to the new
  one, and a list that was scrolled would slide by all of its scroll.
- **During a fade the browser takes the page for a picture**, and a press lands on `<html>`.
  `handOnPress()` ends the fade and hands the press on. Whatever starts a transition of its own (#41)
  needs it too.
- **The rule stands in the head, not in the stylesheet.** Chromium decides whether to fade before the
  stylesheets have come, and with the rule in one of them the fade was left out about every other time.
- **`<link rel="expect">` holds the first paint until the page is whole.** Without it the old page fades
  into an empty one. A page that would be sent in parts on purpose has to move it.
- **Without the script the theme takes the short length**, because the browser cannot tell it from
  another page. Firefox has no fades between documents, so there it changes at once.
- **Without the script the page after a form with errors comes at once too.** The browser wants the rule
  on both pages, and the one with the errors leaves it out, so that it comes at once itself.
- **A `Frame` needs a name.** `fadePage()` tells a part of the page from the whole one by it.

## Turned down

- **CSS alone.** Nearly everybody has the script, and would see no fade.
- **Whole page loads** (`data-rmx-document`), so that CSS would be enough. The theme would then lose the
  form, the scroll and the focus it keeps.
- **Names for the panel or for the content.** The first adds nothing, the second makes a scrolled list
  slide.
