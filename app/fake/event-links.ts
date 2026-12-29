import { html } from "remix/html-template"

import { routes } from "../routes.ts"

const EVENTS = [
  ["svatba-novotnych", "josef-novotny", "a wedding of two"],
  ["rodinny-sraz", "vojtech-novotny", "an event nobody is placed at"],
  ["pohreb-anny", "anna-novakova", "one with an older description"],
  ["padl-na-fronte", "terezie-novotna", "a death, from somebody related"],
  ["narozeni-maleho", "maly", "a birth that is a span"],
  ["stehovani-do-sedlce", "terezie-novotna", "one that is nobody's own"],
] as const

/** The form of an event in each of its shapes, for the page of controls. */
export const drawEventLinks = () =>
  EVENTS.map(
    ([eventId, personId, label], index) =>
      html`${index > 0 ? ", " : ""}<a
          href="${routes.persons.editEvent.href({ eventId, personId })}"
          >${label}</a
        >`
  )

const VIEWS: [searchParams: Record<string, string>, label: string][] = [
  [{ layout: "list" }, "in a list"],
  [{ dates: "missing" }, "with a date to look for"],
  [{ fromYear: "1900", toYear: "1940" }, "of a range of years"],
  [{ dates: "missing", toYear: "1800" }, "none at all"],
  [{ fromYear: "19" }, "of a year nobody can read"],
]

const ENTRIES: [searchParams: Record<string, string>, label: string][] = [
  [{}, "empty"],
  [{ layout: "list" }, "beside the list"],
  [{ after: "svatba-novotnych" }, "after a wedding"],
  [{ after: "padl-na-fronte", fromYear: "1950" }, "after one the filter hides"],
]

/** The form of a new event beside the others, for the page of controls. */
export const drawEntryLinks = () =>
  ENTRIES.map(
    ([searchParams, label], index) =>
      html`${index > 0 ? ", " : ""}<a
          href="${routes.events.addEvent.href(null, { searchParams })}"
          >${label}</a
        >`
  )

/** The page of all events narrowed down, for the page of controls. */
export const drawEventViews = () =>
  VIEWS.map(
    ([searchParams, label], index) =>
      html`${index > 0 ? ", " : ""}<a
          href="${routes.events.index.href(null, { searchParams })}"
          >${label}</a
        >`
  )