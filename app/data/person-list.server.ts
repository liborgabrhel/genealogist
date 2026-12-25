import { type Database } from "remix/data-table"

import { foldText } from "../utils/fold-text.ts"
import { compareDateSpans } from "../utils/partial-date.ts"
import { type DateSpan } from "../utils/public/date-text.ts"
import { findLives, type PersonLife } from "./person-lives.server.ts"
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

export type PersonListRow = Pick<
  PersonRow,
  "id" | "first_name" | "last_name" | "birth_last_name" | "gender"
> & { life: PersonLife }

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

/**
 * Reads one page of the list. Everybody is read for it, because SQLite neither sorts Czech, where
 * _Hájek_ comes before _Chalupa_, nor finds _Čapek_ under _capek_.
 */
export async function findPersonList(
  database: Database,
  view: PersonListView
): Promise<PersonList> {
  const people = await database
    .query(persons)
    .select("id", "first_name", "last_name", "birth_last_name", "gender")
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
  return {
    view: { ...view, page },
    rows: found.slice((page - 1) * PERSONS_ON_PAGE, page * PERSONS_ON_PAGE),
    pageCount,
    foundCount: found.length,
    personCount: everybody.length,
    livingCount: everybody.filter(({ life }) => life.state.kind === "living")
      .length,
  }
}

function hasWords(person: PersonListRow, words: string[]): boolean {
  const names = [person.first_name, person.last_name, person.birth_last_name]
    .filter((name) => name !== null)
    .map(foldText)
  return words.every((word) => names.some((name) => name.includes(word)))
}

function comparePersons(
  first: PersonListRow,
  second: PersonListRow,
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

const { compare: compareTexts } = new Intl.Collator("cs")

function compareNames(first: PersonListRow, second: PersonListRow): number {
  return (
    compareTexts(first.last_name, second.last_name) ||
    compareTexts(first.first_name ?? "", second.first_name ?? "")
  )
}

const UNKNOWN: DateSpan = { start: { precision: "unknown" }, end: null }

function birthOf({ life }: PersonListRow): DateSpan {
  return life.birth?.date ?? UNKNOWN
}

function hasYear({ end, start }: DateSpan): boolean {
  return start.year !== undefined || end?.year !== undefined
}