import { type Database } from "remix/data-table"

import { foldText } from "../utils/fold-text.ts"
import { compareDateSpans } from "../utils/partial-date.ts"
import { writePersonRole } from "../utils/person-role.ts"
import { type DateSpan } from "../utils/public/date-text.ts"
import { findLives, type PersonLife } from "./person-lives.server.ts"
import { birthOf, compareNames } from "./person-order.ts"
import { findRelatives, type Relative } from "./relationships.server.ts"
import { persons, type PersonRow } from "./tables.ts"

/** What of the list is shown, and in what order. */
export type PersonListView = {
  /** Every word of it has to be in a name of the person. Empty finds everybody. */
  search: string
  sort: "name" | "birth"
  isDescending: boolean
  /** From 1. One past the end shows the last. */
  page: number
}

type ListedPerson = Pick<
  PersonRow,
  "id" | "first_name" | "last_name" | "birth_last_name" | "gender"
> & { life: PersonLife }

export type PersonListRow = ListedPerson & {
  parents: Relative[]
  /** What they are to a relative, when their first name is missing and they have one (12p). */
  role: string | null
}

export type PersonList = {
  /** What was asked for, with the page that is shown. */
  view: PersonListView
  /** The persons of the page. */
  rows: PersonListRow[]
  pageCount: number
  foundCount: number
  /** In the whole archive, whatever the search. */
  personCount: number
  livingCount: number
}

export const PERSONS_ON_PAGE = 50

const COLUMNS = [
  "id",
  "first_name",
  "last_name",
  "birth_last_name",
  "gender",
] as const

/**
 * Reads one page of the list. Everybody is read for it, because SQLite neither sorts Czech, where
 * _Hájek_ comes before _Chalupa_, nor finds _Čapek_ under _capek_. The relatives are read only for
 * the persons of the page.
 */
export async function findPersonList(
  database: Database,
  view: PersonListView
): Promise<PersonList> {
  const people = await database
    .query(persons)
    .select(...COLUMNS)
    .all()
  const lives = await findLives(
    database,
    people.map(({ id }) => id)
  )
  const everybody = people.flatMap((person) => {
    const life = lives.get(person.id)
    return life ? [{ ...person, life }] : []
  })

  const words = foldText(view.search).split(/\s+/)
  const found = everybody
    .filter((person) => hasWords(person, words))
    .toSorted((first, second) => comparePersons(first, second, view))
  const pageCount = Math.max(1, Math.ceil(found.length / PERSONS_ON_PAGE))
  const page = Math.min(view.page, pageCount)
  const shown = found.slice(
    (page - 1) * PERSONS_ON_PAGE,
    page * PERSONS_ON_PAGE
  )
  return {
    view: { ...view, page },
    rows: await addRelatives(database, shown),
    pageCount,
    foundCount: found.length,
    personCount: everybody.length,
    livingCount: everybody.filter(({ life }) => life.state.kind === "living")
      .length,
  }
}

/** Reads one person as the list has them, or `null` when there is none with the id. */
export async function findListedPerson(
  database: Database,
  id: string
): Promise<PersonListRow | null> {
  const people = await database
    .query(persons)
    .where({ id })
    .select(...COLUMNS)
    .all()
  const lives = await findLives(database, [id])
  const [row] = await addRelatives(
    database,
    people.map((person) => ({ ...person, life: lives.get(id)! }))
  )
  return row ?? null
}

async function addRelatives(
  database: Database,
  people: ListedPerson[]
): Promise<PersonListRow[]> {
  const relatives = await findRelatives(
    database,
    people.map(({ id }) => id)
  )
  return people.map((person) => {
    const known = relatives.get(person.id)!
    const { first_name, gender } = person
    const role = first_name === null ? writePersonRole(gender, known) : null
    return { ...person, parents: known.parents, role }
  })
}

function hasWords(person: ListedPerson, words: string[]): boolean {
  const names = [person.first_name, person.last_name, person.birth_last_name]
    .filter((name) => name !== null)
    .map(foldText)
  return words.every((word) => names.some((name) => name.includes(word)))
}

function comparePersons(
  first: ListedPerson,
  second: ListedPerson,
  { isDescending, sort }: PersonListView
): number {
  const direction = isDescending ? -1 : 1
  if (sort === "name") {
    return (
      direction * compareNames(first, second) ||
      compareDateSpans(birthOf(first), birthOf(second))
    )
  }

  // Who has no year is last in both directions.
  const isFirstDated = hasYear(birthOf(first))
  if (isFirstDated !== hasYear(birthOf(second))) return isFirstDated ? -1 : 1
  return (
    direction * compareDateSpans(birthOf(first), birthOf(second)) ||
    compareNames(first, second)
  )
}

function hasYear({ end, start }: DateSpan): boolean {
  return start.year !== undefined || end?.year !== undefined
}