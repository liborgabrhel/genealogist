import { EMPTY_ARCHIVE, type FakeArchive } from "./fake-archive.ts"
import { birth, death } from "./fake-life.ts"

/**
 * Two persons who are married to each other, so there is nobody left to be a partner of either (14g).
 * When one of them is deleted, the other can be connected only with a new person.
 */
export const MARRIED_PAIR: FakeArchive = {
  ...EMPTY_ARCHIVE,
  events: [
    birth("adam-kral", "1871"),
    death("adam-kral", "1939"),
    birth("berta-kralova", "1875"),
    death("berta-kralova", "1952"),
  ],
  persons: [
    {
      key: "adam-kral",
      firstName: "Adam",
      lastName: "Král",
      gender: "male",
      isAlive: false,
      parents: [],
    },
    {
      key: "berta-kralova",
      firstName: "Berta",
      lastName: "Králová",
      gender: "female",
      isAlive: false,
      parents: [],
    },
  ],
  relationships: [["adam-kral", "spouse", "berta-kralova"]],
}