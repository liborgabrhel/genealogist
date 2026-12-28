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