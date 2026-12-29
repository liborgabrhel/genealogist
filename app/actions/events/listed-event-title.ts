import { type ListedEvent } from "../../data/event-list.server.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { NAMES_IN_TITLE, writeOtherNames } from "../persons/event-title.ts"

/** What the event is called in its form too, by its own name or by its type and those whose it is (15j). */
export function writeListedTitle({ name, owners, type }: ListedEvent): string {
  if (name !== null) return name
  if (owners.length === 0) return type.name
  const names = owners
    .slice(0, NAMES_IN_TITLE)
    .map(({ first_name, last_name, role }) =>
      writePersonName(first_name, last_name, role ?? undefined)
    )
  return `${type.name}: ${names.join(", ")}${writeOtherNames(owners.length)}`
}