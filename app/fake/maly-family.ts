import { type FakeArchive } from "./fake-archive.ts"
import { birth, death } from "./fake-life.ts"

/**
 * The Malý family has what the form of a person treats apart (12g): a birth of twins, a death that
 * takes a name, a note and somebody else with it, one that may be another person's too, a birth that
 * is a span, and a man known by his last name alone. In the list it has a mother alone (12o). Two of the
 * children are written down as siblings although they share her (14s).
 */
export const MALY_FAMILY: Pick<
  FakeArchive,
  "events" | "persons" | "relationships"
> = {
  persons: [
    {
      key: "maly",
      lastName: "Malý",
      gender: "male",
      isAlive: false,
      parents: [],
    },
    {
      key: "anna-mala",
      firstName: "Anna",
      lastName: "Malá",
      gender: "female",
      isAlive: false,
      parents: [],
    },
    {
      key: "frantisek-maly",
      firstName: "František",
      lastName: "Malý",
      gender: "male",
      isAlive: false,
      note: "Narozen před svatbou, otec v matrice není.",
      parents: ["anna-mala"],
    },
    {
      key: "alois-maly",
      firstName: "Alois",
      lastName: "Malý",
      gender: "male",
      isAlive: false,
      parents: ["maly", "anna-mala"],
    },
    {
      key: "rozalie-mala",
      firstName: "Rozálie",
      lastName: "Malá",
      gender: "female",
      isAlive: false,
      parents: ["maly", "anna-mala"],
    },
  ],
  relationships: [
    ["maly", "spouse", "anna-mala"],
    [
      "frantisek-maly",
      "sibling",
      "alois-maly",
      "Zapsáno dřív, než se našla matrika s matkou.",
    ],
  ],
  events: [
    { ...birth("maly", "1838–1842", "Křesetice"), key: "narozeni-maleho" },
    death("maly", "1901", "Křesetice"),
    birth("anna-mala", "1850", "Křesetice"),
    death("anna-mala", "11. 1919", "Křesetice"),
    birth("frantisek-maly", "17. 1. 1870", "Křesetice"),
    death("frantisek-maly", "8. 8. 1931", "Křesetice"),
    {
      date: "3. 2. 1875",
      name: "Narození dvojčat Malých",
      persons: ["alois-maly", "rozalie-mala"],
      place: "Křesetice",
      type: "birth",
    },
    {
      ...death("alois-maly", "9. 1916", "Halič"),
      key: "padl-na-fronte",
      name: "Padl na frontě",
      note: "Podle zápisu na pomníku v Křeseticích.",
      related: ["terezie-novotna"],
    },
    {
      ...death("rozalie-mala", "okolo 1950", "Křesetice"),
      key: "umrti-rozalie",
      unrecorded: ["terezie-novotna"],
    },
  ],
}