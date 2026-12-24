import {
  type FakeArchive,
  type FakeEvent,
  type FakePerson,
} from "./fake-archive.ts"

/** How many persons each generation has, 248 in all, as in the design canvas. */
const GENERATION_SIZES = [8, 16, 32, 48, 64, 80]
const FIRST_BIRTH_YEAR = 1820
const YEARS_BETWEEN_GENERATIONS = 28
/** The first generation somebody could have photographed. */
const FIRST_PHOTOGRAPHED_GENERATION = 2
/** Whoever would have died after it is alive, whatever day the archive is made. */
const LAST_YEAR = 2025

const MEN = "Jan Josef František Václav Karel Antonín Jaroslav Tomáš".split(" ")
const WOMEN = "Marie Anna Božena Jarmila Věra Hana Ludmila Zdeňka".split(" ")
const SURNAMES = [
  ["Horák", "Horáková"],
  ["Beneš", "Benešová"],
  ["Černý", "Černá"],
  ["Kučera", "Kučerová"],
] as const
const PLACES = ["Kolín", "Čáslav", "Kutná Hora", "Nymburk", "Poděbrady"]

type Surname = (typeof SURNAMES)[number]

/** The item at the index, counted round. */
function pick<T>(items: readonly T[], index: number): T {
  return items[index % items.length] as T
}

/**
 * An archive large enough to show what does not fit: long lists, wide generations and a photo of
 * almost everybody. It is the same every time, because nothing in it is random.
 *
 * In every generation an even index is a man and the next one his wife. The children of a
 * generation are divided among the couples of the one before it.
 */
export function createLargeArchive(): FakeArchive {
  const persons: FakePerson[] = []
  const events: FakeEvent[] = []
  const marriages: FakeArchive["marriages"] = []
  const photos: FakeArchive["photos"] = []
  let surnamesAbove: Surname[] = []

  for (const [generation, size] of GENERATION_SIZES.entries()) {
    const couplesAbove = surnamesAbove.length
    const bornInto = (index: number): Surname => {
      if (couplesAbove === 0) return pick(SURNAMES, index)
      return surnamesAbove[Math.floor((index * couplesAbove) / size)] as Surname
    }
    const surnames: Surname[] = []

    for (let index = 0; index < size; index += 1) {
      const isMan = index % 2 === 0
      const key = `person-${generation}-${index}`
      const [manSurname, womanSurname] = bornInto(index)
      const marriedSurname = bornInto(index - (index % 2))[1]
      const firstName = pick(isMan ? MEN : WOMEN, (index >> 1) + generation)
      const lastName = isMan ? manSurname : marriedSurname
      const birthYear =
        FIRST_BIRTH_YEAR + generation * YEARS_BETWEEN_GENERATIONS + (index % 12)
      const deathYear = birthYear + 45 + ((index * 7) % 40)
      const isAlive = deathYear > LAST_YEAR
      const couple = Math.floor((index * couplesAbove) / size)

      persons.push({
        key,
        firstName,
        lastName,
        ...(!isMan && womanSurname !== marriedSurname
          ? { birthLastName: womanSurname }
          : {}),
        gender: isMan ? "male" : "female",
        isAlive,
        nationality: "česká",
        parents:
          couplesAbove === 0
            ? []
            : [
                `person-${generation - 1}-${couple * 2}`,
                `person-${generation - 1}-${couple * 2 + 1}`,
              ],
      })
      events.push({
        date: calendarDay(birthYear, index),
        name: `Narození: ${firstName} ${isMan ? manSurname : womanSurname}`,
        persons: [key],
        place: pick(PLACES, index),
        type: "birth",
      })
      if (!isAlive) {
        events.push({
          date: calendarDay(deathYear, index * 5),
          name: `Úmrtí: ${firstName} ${lastName}`,
          persons: [key],
          place: pick(PLACES, index + 1),
          type: "death",
        })
      }
      if (generation >= FIRST_PHOTOGRAPHED_GENERATION) {
        photos.push({
          key: `photo-${key}`,
          name: `${firstName} ${lastName}, portrét č. ${photos.length + 1}`,
          persons: [key],
          type: "Portrét",
        })
      }
      if (isMan) surnames.push(bornInto(index))
      else marriages.push([`person-${generation}-${index - 1}`, key])
    }
    surnamesAbove = surnames
  }

  return { documents: [], events, marriages, persons, photos, residences: [] }
}

function calendarDay(year: number, seed: number): string {
  const month = String((seed % 12) + 1).padStart(2, "0")
  const day = String((seed % 28) + 1).padStart(2, "0")
  return `${year}-${month}-${day}`
}