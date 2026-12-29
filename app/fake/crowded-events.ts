import { type FakeEvent } from "./fake-archive.ts"

const listPersons = (generation: number, count: number) =>
  Array.from({ length: count }, (_, index) => `person-${generation}-${index}`)

/**
 * Events of the large archive that have too much or too little for a card: many persons, more owners than
 * a title names, long texts, nobody at all, and a span whose end nobody knows (15q).
 */
export const CROWDED_EVENTS: FakeEvent[] = [
  {
    date: "1852–?",
    name: "Služba na panství",
    persons: ["person-0-0"],
    place: "Kolín",
    type: "Zaměstnání",
  },
  {
    date: "1855",
    key: "bez-osob",
    persons: [],
    type: "Neurčený typ",
  },
  {
    date: "14. 5. 1856",
    key: "slavnost",
    name: "Slavnostní odhalení pomníku padlým z napoleonských válek za účasti všech žijících sourozenců a jejich rodin",
    note: "Podle zápisu v obecní kronice, díl druhý. Kronikář jmenuje jen řečníky, rodinu zmiňuje jednou větou na konci. Kresba z toho dne je v krabici č. 2, na rubu je tužkou napsaný rok 1857, kronika má ale datum i s hodinou, takže platí spíš ona. Kdo na kresbě stojí, se už nikdo nedozví, protože popisek někdo odstřihl i s rohem papíru.",
    persons: ["person-0-1"],
    place: "Kutná Hora, náves u kaple sv. Jana Nepomuckého",
    type: "Slavnostní shromáždění spolku vysloužilců",
  },
  {
    date: "1857",
    key: "stehovani-peti",
    persons: listPersons(0, 5),
    place: "Čáslav",
    related: ["person-0-5"],
    type: "moving",
  },
  {
    date: "1866",
    key: "velky-sraz",
    name: "Rodinný sraz v Čáslavi",
    persons: [],
    place: "Čáslav",
    type: "Setkání",
    unrecorded: [...listPersons(0, 8), ...listPersons(1, 12)],
  },
]