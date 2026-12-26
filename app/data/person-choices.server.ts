import { type Database } from "remix/data-table"

import { writeLifeYears } from "../utils/public/life-years.ts"
import { compareDateSpans } from "../utils/partial-date.ts"
import { type PersonChoice } from "../utils/public/person-choice.ts"
import { findLives } from "./person-lives.server.ts"
import { birthOf, compareNames } from "./person-order.ts"
import { findPersonRoles } from "./person-roles.server.ts"
import { listParentLinks } from "./relationships.server.ts"
import { persons } from "./tables.ts"

/** Everybody a form can offer, in the order of the list of persons. */
export async function findPersonChoices(
  database: Database
): Promise<PersonChoice[]> {
  const people = await database
    .query(persons)
    .select("id", "first_name", "last_name", "birth_last_name", "gender")
    .all()
  const ids = people.map(({ id }) => id)
  const lives = await findLives(database, ids)
  const roles = await findPersonRoles(database, ids)
  const children = Map.groupBy(
    await listParentLinks(database),
    ({ parentId }) => parentId
  )

  return people
    .flatMap((person) => {
      // Somebody may have been deleted since the first query.
      const life = lives.get(person.id)
      return life ? [{ ...person, life }] : []
    })
    .toSorted(
      (first, second) =>
        compareNames(first, second) ||
        compareDateSpans(birthOf(first), birthOf(second))
    )
    .map(({ first_name, gender, id, life, ...person }) => ({
      id,
      firstName: first_name,
      lastName: person.last_name,
      birthLastName: person.birth_last_name,
      role: roles.get(id) ?? null,
      gender,
      isLiving: life.state.kind === "living",
      years: writeLifeYears(life),
      birthPlace: life.birth?.place ?? null,
      childCount: children.get(id)?.length ?? 0,
    }))
}