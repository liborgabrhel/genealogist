# The design project

The design that decides this app lives in an artifact on claude.ai, reached through the `Artifact`
tool or the `claude-artifacts` connector.

| What              | Artifact                                          | Holds                                                                                                 |
| ----------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **Design canvas** | https://claude.ai/artifact/GraKFV1omgsMcxX7m7p8HC | _GENEALOGIST_APP_ — the pages (`Main.dc.html` is `00 Úvod a mapa`), `genealogist.css`, `navrh.css`     |

The canvas is private to its owner. Its content is under `project/`.

## Where it starts

The canvas was created on 24 Dec 2026 from the older _Genealogist_ artifact, which stays as it was.
It keeps that design's look: sand and sepia, verdigris as the accent, Source Serif 4 for names, IBM
Plex Sans for the rest. The way it is written down (numbered pages, anchors, rules next to the
screen, `URL` lines, open decisions on their own page) follows the _VDM\_\*_ canvases.

There is no separate design system. Colours, type and shadows are custom properties in
`project/genealogist.css`, for `.light` and `.dark`; pages 01 and 02 show them. A screen uses the
properties only, never a hex value. `project/navrh.css` is the chrome of the pages, not of the app.

## Pages

Every screen has an anchor (`11a`) that is never renumbered. The map is on `00 Úvod a mapa` and in
`project/canvas.json`; this table follows them.

| Page               | File                      | Anchors | What it draws                                                              |
| ------------------ | ------------------------- | ------- | -------------------------------------------------------------------------- |
| 00 Úvod a mapa     | `Main.dc.html`            | 00a–00e | what the app is for, who uses it, the states, the map, the legend          |
| 01 Vzhled          | `01-Vzhled.dc.html`       | 01a–01h | palettes, roles in both themes, type, shapes, icons, contrast, the mark, motion    |
| 02 Součástky       | `02-Soucastky.dc.html`    | 02a–02f | buttons, fields, pickers, person and feedback, the app panel, a dialog |
| 02 Záznam          | `02-Zaznam.dc.html`       | 02h–02i, 02q | a record: its card, a missing fact, a relative, an event; the panel about one beside what is gone through; a form that stands there |
| 02 Seznam          | `02-Seznam.dc.html`       | 02g, 02p | a search with sorting and pages; a filter |
| 02 Měřítko         | `02-Meritko.dc.html`      | 02j–02l | the buttons that zoom, the scale between them; the numbers of generations and a scrollbar; marks and their switches |
| 02 Nápověda        | `02-Napoveda.dc.html`     | 02m–02o | a field that suggests what the archive has, a likely typo, a value it does not have |
| 03 K rozhodnutí    | `03-K-rozhodnuti.dc.html` | 03a–03b | where the design and the data model differ, what the conversion chose      |
| 10 Přehled         | `10-Prehled.dc.html`      | 10a–10d | the overview, an empty archive, loading and messages, one page into another |
| 11 Rodokmen        | `11-Rodokmen.dc.html`     | 11a–11d | the tree, a node and its states, a wide generation, two marriages          |
| 11 Strom osoby     | `11-Strom-osoby.dc.html`  | 11e–11g | the tree as it is built: its head and rows, a node and its states, wider than the window |
| 11 Příbuzní ve stromu | `11-Pribuzni-ve-stromu.dc.html` | 11h–11j | siblings and their number, more partners and parents, nobody else |
| 11 Panel osoby     | `11-Panel-osoby.dc.html`  | 11k–11m | the panel about a person beside their tree, longer or shorter than it, in a narrow window |
| 11 Obsah panelu    | `11-Obsah-panelu.dc.html` | 11n–11o | who and what is in the panel, to a dialog and back |
| 11 Pohyb po stromu | `11-Pohyb-po-stromu.dc.html` | 11p–11s | the row over the tree, its scales, what the mouse, a touchpad and fingers do, in a narrow window |
| 11 Cesta ve stromu | `11-Cesta-ve-stromu.dc.html` | 11t–11u | the arrow keys, the way to the person in the middle |
| 11 Prázdné místo   | `11-Prazdne-misto.dc.html` | 11v–11w | the place of a parent who is missing and its states, to the form and back |
| 11 Generace ve stromu | `11-Generace-ve-stromu.dc.html` | 11x–11y | the choice of generations, the number of persons, where the archive goes on, in a narrow window |
| 11 Vyšší strom     | `11-Vyssi-strom.dc.html`  | 11z     | a tree higher than the window, one finger, what a new generation moves |
| 11 Značky ve stromu | `11-Znacky-ve-stromu.dc.html` | 11aa–11ab | the marks of a person without parents and of an incomplete record, their switches, the lines switched off |
| 12 Osoby           | `12-Osoby.dc.html`        | 12a, 12e, 12k, 12m–12n | the list, checks; the list in detail, its search, on a phone |
| 12 Výběr osoby     | `12-Vyber-osoby.dc.html`  | 12c, 12t–12v | choosing one person or several: the keys, without a script, the side of the menu, on a phone |
| 12 Řádek osoby     | `12-Radek-osoby.dc.html`  | 12l, 12o–12p | a row of the list: its years and states, the parents, a person without a first name |
| 12 Formulář osoby  | `12-Formular-osoby.dc.html` | 12b, 12f–12j | add and edit, a birth that is shared, leaving, errors, saving |
| 12 Smazání osoby   | `12-Smazani-osoby.dc.html` | 12d, 12q–12s | the question before a person is deleted, its states and words, on a phone, the messages after it |
| 13 Detail osoby    | `13-Detail-osoby.dc.html` | 13a–13b | where a person's record is heading, a record with little in it             |
| 13 Stránka osoby   | `13-Stranka-osoby.dc.html` | 13c–13i | the page of a person as it is built: the head, the timeline, the relationships, a person with a name only, narrow windows, the ways here and back |
| 14 Přidat vztah    | `14-Pridat-vztah.dc.html` | 14a, 14f–14i | add a relationship, the kind of a partner, whom a role leaves out, errors, without a script, on a phone |
| 14 Kontroly vztahu | `14-Kontroly-vztahu.dc.html` | 14c–14d, 14k–14n | what is checked, a circle, a warning and its confirmation, the words of a refusal, the notes after a save, on a phone |
| 14 Nová osoba      | `14-Nova-osoba.dc.html`   | 14o–14r | a relative who is not in the archive yet, the offer in the menu, errors, warnings and edges, on a phone |
| 14 Vztahy          | `14-Vztahy.dc.html`       | 14b, 14e, 14j, 14t–14u | all relationships of one person, an empty slot, from the list and back, edges, on a phone |
| 14 Sourozenci      | `14-Sourozenci.dc.html`   | 14s, 14aa–14ac | the kinds of siblings from the parents, a written one who may be only a stepsibling, what to write instead, on a phone |
| 14 Úprava vztahu   | `14-Uprava-vztahu.dc.html` | 14v–14z | change a relationship, what cannot be chosen and why, the question before it is deleted, the messages and the focus after it, on a phone |
| 15 Události        | `15-Udalosti.dc.html`     | 15a–15c | events, add an event with an incomplete date                               |
| 15 Osa archivu     | `15-Osa-archivu.dc.html`  | 15p–15r, 15z | all events of the archive on a timeline: a card, a date to look for or left unknown, the focus and the messages |
| 15 Filtr událostí  | `15-Filtr-udalosti.dc.html` | 15s–15u | the filter over the events, the counts, an empty page |
| 15 Seznam událostí | `15-Seznam-udalosti.dc.html` | 15v | the same events as a list |
| 15 Zápis vedle osy | `15-Zapis-vedle-osy.dc.html` | 15w–15x | a new event written beside the timeline, what stays after a save |
| 15 Osa na telefonu | `15-Osa-na-telefonu.dc.html` | 15y | the timeline, the filter and the form on a phone |
| 15 Přidat událost  | `15-Pridat-udalost.dc.html` | 15d–15f | add an event over the page of a person, whose it is, what stays after a save |
| 15 Kontroly události | `15-Kontroly-udalosti.dc.html` | 15h–15i | what is refused; the warnings before an event that is unlikely |
| 15 Událost na telefonu | `15-Udalost-na-telefonu.dc.html` | 15g | the form on a phone and without a script |
| 15 Úprava události | `15-Uprava-udalosti.dc.html` | 15j–15l | correct an event: the form and its header, whom nobody has placed, on a phone |
| 15 Smazání události | `15-Smazani-udalosti.dc.html` | 15m–15o | the question before an event is deleted, the messages and the focus after a correction, a deletion and a return |
| 16 Místa           | `16-Mista.dc.html`        | 16a     | a residence, who lived there, the map                                      |
| 17 Fotky           | `17-Fotky.dc.html`        | 17a–17b | the grid with bulk upload, one photo                                       |
| 18 Dokumenty       | `18-Dokumenty.dc.html`    | 18a     | the list with a preview                                                    |
| 20 Nastavení       | `20-Nastaveni.dc.html`    | 20a–20c | preferences and backup, code lists, a value in use                         |
| 30 Tmavý motiv     | `30-Tmavy-motiv.dc.html`  | 30a–30b | the tree and a person in the dark theme                                    |
| 31 Telefon         | `31-Telefon.dc.html`      | 31a–31d | the line of ancestors, a person, filters, quick entry                      |
| 32 3D pohled       | `32-3D-pohled.dc.html`    | 32a     | a concept only, last in the order of work                                  |
| Součástky          | `Panel.dc.html`           | —       | the panel every screen imports                                             |
| Součástky          | `Prechod.dc.html`         | —       | one moment of a fade between two screens, for 10d                          |

The text of the screens is Czech. A `URL` line gives the route; what `app/routes.ts` does not have
yet is marked in it.

The family in the drawings is made up and the same on every page. Page 11 is its reference: Anna
Nováková, born Novotná, 1934–2019.

## Reading a page

Save the page from the artifact to a file, then print the screen you need:

```bash
node .agents/skills/ask-design/design-screen.ts "<saved file>" 11a
```

Without an anchor it lists the screens the page holds. A question the design has to answer goes
through the `ask-design` skill, which has the `ux-designer` agent draw the answer into the canvas.

## The mark

Page 01g. The files in the app are `public/favicon.svg`, `public/favicon.ico` (16, 32 and 48 px; the
16 px one is drawn separately on whole pixels) and `public/apple-touch-icon.png` (180 px).

## Open decisions

`03 K rozhodnutí` lists what the design assumes and the data model does not have (03a), and what the
conversion chose and the owner has to confirm (03b). When one is decided, its row says so with the
date and the page that draws it is corrected in the same pass.
