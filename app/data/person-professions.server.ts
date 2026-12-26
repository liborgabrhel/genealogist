import { type Database, eq } from "remix/data-table"

import { personProfessions, professions } from "./tables.ts"

/** The names of what the person did for a living, by name, because nobody has written since when. */
export async function findPersonProfessions(
  database: Database,
  personId: string
): Promise<string[]> {
  const rows = await database
    .query(personProfessions)
    .join(professions, eq(personProfessions.profession_id, professions.id))
    .where(eq(personProfessions.person_id, personId))
    .select({ name: professions.name })
    .all()
  return rows
    .map(({ name }) => name)
    .toSorted((first, second) => first.localeCompare(second, "cs"))
}