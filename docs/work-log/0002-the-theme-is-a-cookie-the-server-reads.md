# 0002. The theme is a cookie the server reads

- Date: 2026-12-24
- Issues: #19

## Context

The design has a light and a dark theme (01b, 30a). The pages follow the system until somebody
chooses one, the choice has to survive a restart of the browser, and the other theme must not flash
before it. Forms work without a script here, and the switch in the panel (#20) is one of them.

## Outcome

A form sends the choice to `POST /theme`, which keeps it in the cookie `genealogist-theme`. The
server writes it into the `color-scheme` meta of every page, before the styles. The styles set
`color-scheme` from that meta, and every colour is one property with a value for each theme,
`light-dark(…)`.

## What follows

- A component uses a property and never asks which theme it is in. An element that sets its own
  `color-scheme` gets the other theme's properties inside it, but has to set `color` again: the
  inherited one was already worked out on `body`.
- The choice belongs to the browser, not to the archive, so a backup does not carry it. #74 wants the
  preferences in the archive; it decides whether the theme joins them, and then the cookie can stay
  as what the first paint reads.
- A page without the meta follows the system, so nothing breaks when the cookie is lost.

## Turned down

- **`localStorage` with a script in the head.** The usual way for a site with no server of its own.
  Here it would leave the switch dead without a script.
- **A class `.dark` with a second set of properties,** as the canvas has it. It would need its own
  rule for the system's theme and every colour written twice in two places.
