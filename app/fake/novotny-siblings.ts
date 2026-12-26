import { type FakeArchive } from "./fake-archive.ts"
import { birth, death } from "./fake-life.ts"

/**
 * Those who show the kinds of siblings (14s). Zdeněk Hájek has one of each: a sister with whom he shares
 * two of his three parents, a half-brother by his adoptive father, and the children of his step-mother.
 * Pavel Malý is written down as a brother of the younger František Novotný, and by the parents he is only
 * a stepbrother. Jarmila Kučerová need not be written down as a sister of Oldřich, who is her
 * half-brother by the parents (14aa).
 */
export const NOVOTNY_SIBLINGS: Pick<
  FakeArchive,
  "events" | "persons" | "relationships"
> = {
  persons: [
    {
      key: "jarmila-kucerova",
      firstName: "Jarmila",
      lastName: "Kučerová",
      gender: "female",
      isAlive: false,
      parents: ["vilem-kucera", "ruzena-hajkova"],
    },
    {
      key: "frantiska-kucerova",
      firstName: "Františka",
      lastName: "Kučerová",
      gender: "female",
      isAlive: false,
      parents: [],
    },
    {
      key: "oldrich-kucera",
      firstName: "Oldřich",
      lastName: "Kučera",
      gender: "male",
      isAlive: false,
      parents: ["vilem-kucera", "frantiska-kucerova"],
    },
    {
      key: "josefa-mala",
      firstName: "Josefa",
      lastName: "Malá",
      gender: "female",
      isAlive: false,
      parents: [],
    },
    {
      key: "libuse-mala",
      firstName: "Libuše",
      lastName: "Malá",
      gender: "female",
      isAlive: false,
      parents: ["josefa-mala"],
    },
    {
      key: "bohumil-maly",
      firstName: "Bohumil",
      lastName: "Malý",
      gender: "male",
      isAlive: false,
      parents: ["josefa-mala"],
    },
    {
      key: "pavel-maly",
      firstName: "Pavel",
      lastName: "Malý",
      gender: "male",
      isAlive: true,
      parents: ["jana-novotna"],
    },
  ],
  relationships: [
    ["vilem-kucera", "spouse", "frantiska-kucerova"],
    ["antonin-hajek", "spouse", "josefa-mala"],
    ["josefa-mala", "step-parent", "zdenek-hajek"],
    ["jarmila-kucerova", "sibling", "oldrich-kucera"],
    [
      "pavel-maly",
      "sibling",
      "frantisek-novotny-ml",
      "Bydleli spolu od roku 1968.",
    ],
  ],
  events: [
    birth("jarmila-kucerova", "1926", "Sedlec"),
    death("jarmila-kucerova", "2003", "Kolín"),
    birth("frantiska-kucerova", "1890", "Kolín"),
    death("frantiska-kucerova", "1919", "Kolín"),
    birth("oldrich-kucera", "1912", "Kolín"),
    death("oldrich-kucera", "1944"),
    birth("josefa-mala", "1894", "Kolín"),
    death("josefa-mala", "1958", "Kolín"),
    birth("libuse-mala", "1915", "Kolín"),
    death("libuse-mala", "1999", "Kolín"),
    birth("bohumil-maly", "1918", "Kolín"),
    death("bohumil-maly", "1981", "Praha"),
    birth("pavel-maly", "1959", "Čáslav"),
  ],
}