import { type FakeArchive } from "./fake-archive.ts"
import { birth, death } from "./fake-life.ts"
import { NOVOTNY_SIBLINGS } from "./novotny-siblings.ts"

/**
 * The relatives around the Novotný family show what the list says of parents (12o) and of people
 * without a first name (12p): three parents, one whose sex is not stated, and somebody told by a
 * child, a spouse, a parent, a sibling, a former partner, or by nobody. With them the archive has
 * every type of relationship, and one man who is both a father and a stepfather of the same son, which
 * the overview of relationships says at both (14t). The second Josef Novotný is no relative, only a namesake (12c), and Karel
 * Hájek is there to be told that he can hardly be living.
 */
export const NOVOTNY_RELATIVES: Pick<
  FakeArchive,
  "events" | "persons" | "relationships"
> = {
  persons: [
    ...NOVOTNY_SIBLINGS.persons,
    { key: "dvorak", lastName: "Dvořák", isAlive: false, parents: [] },
    {
      key: "antonin-hajek",
      firstName: "Antonín",
      lastName: "Hájek",
      gender: "male",
      isAlive: false,
      parents: [],
    },
    {
      key: "vilem-kucera",
      firstName: "Vilém",
      lastName: "Kučera",
      gender: "male",
      isAlive: false,
      parents: [],
    },
    {
      key: "ruzena-hajkova",
      firstName: "Růžena",
      lastName: "Hájková",
      gender: "female",
      isAlive: false,
      parents: [],
    },
    {
      key: "zdenek-hajek",
      firstName: "Zdeněk",
      lastName: "Hájek",
      gender: "male",
      isAlive: false,
      note: "Vilém Kučera ho po svatbě s Růženou adoptoval, příjmení si nechal.",
      parentNotes: {
        "vilem-kucera":
          "Adopce podle soudního spisu z roku 1931, který je opsaný v rodinné kronice. V matrice narozených zůstal jako otec Antonín Hájek a na okraj nikdo nic nepřipsal.\n\nZdeněk o adopci podle Heleny věděl odmala a Vilémovi říkal tatínku. Příjmení si nechal, protože pod ním už chodil do školy.",
      },
      parents: ["antonin-hajek", "vilem-kucera", "ruzena-hajkova"],
    },
    {
      key: "jana-novotna",
      firstName: "Jana",
      lastName: "Novotná",
      gender: "female",
      isAlive: false,
      parents: [],
    },
    {
      key: "mala",
      lastName: "Malá",
      gender: "female",
      isAlive: false,
      parents: [],
    },
    {
      key: "novotna",
      lastName: "Novotná",
      gender: "female",
      isAlive: false,
      note: "Zemřela druhý den po narození.",
      parents: ["josef-novotny", "marie-novotna"],
    },
    {
      key: "novotny",
      lastName: "Novotný",
      gender: "male",
      isAlive: false,
      parents: [],
    },
    {
      key: "josef-z-prahy",
      firstName: "Josef",
      lastName: "Novotný",
      gender: "male",
      isAlive: false,
      parents: [],
    },
    {
      // Marked as living, though nobody lives to that age (14m).
      key: "karel-hajek",
      firstName: "Karel",
      lastName: "Hájek",
      gender: "male",
      isAlive: true,
      parents: [],
    },
    { key: "horak", lastName: "Horák", isAlive: true, parents: [] },
    {
      key: "benes",
      lastName: "Beneš",
      gender: "male",
      isAlive: false,
      parents: [],
    },
  ],
  relationships: [
    ...NOVOTNY_SIBLINGS.relationships,
    ["antonin-hajek", "ex-spouse", "ruzena-hajkova"],
    ["vilem-kucera", "spouse", "ruzena-hajkova"],
    ["vilem-kucera", "step-parent", "zdenek-hajek"],
    [
      "zdenek-hajek",
      "partner",
      "helena-novotna",
      "Žili spolu v Sedleci, svatbu neměli.",
    ],
    ["jana-novotna", "spouse", "frantisek-novotny"],
    ["jana-novotna", "step-parent", "frantisek-novotny-ml"],
    ["mala", "spouse", "antonin-novotny"],
    ["novotny", "sibling", "antonin-novotny"],
    ["horak", "ex-partner", "eva-novakova"],
  ],
  events: [
    ...NOVOTNY_SIBLINGS.events,
    birth("antonin-hajek", "1890", "Sedlec"),
    death("antonin-hajek", "1945", "Kolín"),
    birth("vilem-kucera", "24. 6. 1888", "Kolín"),
    death("vilem-kucera", "1967", "Sedlec"),
    birth("ruzena-hajkova", "2. 9. 1897", "Sedlec"),
    death("ruzena-hajkova", "1970", "Sedlec"),
    birth("zdenek-hajek", "10. 4. 1921", "Sedlec"),
    death("zdenek-hajek", "29. 10. 1990", "Sedlec"),
    birth("jana-novotna", "1935", "Čáslav"),
    death("jana-novotna", "12. 2. 2008"),
    birth("mala", "1868", "Sedlec"),
    death("mala", "1890", "Křesetice"),
    birth("novotna", "3. 12. 1929"),
    death("novotna", "4. 12. 1929"),
    death("novotny", "1915"),
    birth("josef-z-prahy", "1935", "Praha"),
    death("josef-z-prahy", "2004", "Praha"),
    birth("karel-hajek", "1902", "Sedlec"),
    birth("horak", "1960", "Praha"),
    { date: "1901", persons: ["benes"], type: "death" },
  ],
}