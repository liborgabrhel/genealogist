import { type Database } from "remix/data-table"

import { persons } from "./tables.ts"

/** The id of the person whose record was saved last, or `undefined` in an empty archive. */
export async function findLastEditedPersonId(
  database: Database
): Promise<string | undefined> {
  const [person] = await database
    .query(persons)
    .orderBy("updated_at", "desc")
    // Two of the same moment keep their order.
    .orderBy("id")
    .limit(1)
    .select("id")
    .all()
  return person?.id
}