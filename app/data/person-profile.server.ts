import { type Database } from "remix/data-table"

import { findPersonEvents, type PersonEvent } from "./person-events.server.ts"
import { findLives, type PersonLife } from "./person-lives.server.ts"
import { findPersonProfessions } from "./person-professions.server.ts"
import { findPerson, type PersonRecord } from "./person-record.server.ts"
import { findPersonRoles } from "./person-roles.server.ts"
import { findRelatives, type Relatives } from "./relationships.server.ts"

/** Everything the page of a person says about them. */
export type PersonProfile = {
  person: PersonRecord
  life: PersonLife
  professions: string[]
  events: PersonEvent[]
  relatives: Relatives
  /** What stands for a missing first name of the person and of each relative, by their id (12p). */
  roles: Map<string, string>
}

/** Reads the profile, or `null` when there is nobody with the id. */
export async function findPersonProfile(
  database: Database,
  id: string
): Promise<PersonProfile | null> {
  const person = await findPerson(database, id)
  if (person === null) return null
  const lives = await findLives(database, [id])
  const relatives = (await findRelatives(database, [id])).get(id)!
  return {
    person,
    life: lives.get(id)!,
    professions: await findPersonProfessions(database, id),
    events: await findPersonEvents(database, id),
    relatives,
    roles: await findPersonRoles(database, [
      id,
      ...Object.values(relatives)
        .flat()
        .map((relative) => relative.id),
    ]),
  }
}