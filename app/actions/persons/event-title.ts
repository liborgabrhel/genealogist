import { type EventRecord } from "../../data/event-record.server.ts"
import { type PersonEvent } from "../../data/person-events.server.ts"
import { writeCount } from "../../utils/public/count-text.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { writePersonName } from "../../utils/public/person-name.ts"

/** The title has the date after them, so the first three have to do. */
const MAX_NAMES = 3

/**
 * What the form of an event is about: its own name, or the type and everybody whose it is, the person it
 * was opened from included (15j).
 */
export function writeEventTitle(
  { name, ownerIds, type }: EventRecord,
  persons: PersonChoice[]
): string {
  if (name !== null) return name
  const names = persons
    .filter(({ id }) => ownerIds.includes(id))
    .map(({ firstName, lastName, role }) =>
      writePersonName(firstName, lastName, role ?? undefined)
    )
  if (names.length === 0) return type.name
  const others = names.length - MAX_NAMES
  const rest =
    others > 0 ? ` a ${writeCount(others, ["další", "další", "dalších"])}` : ""
  return `${type.name}: ${names.slice(0, MAX_NAMES).join(", ")}${rest}`
}

/** The same on the timeline of a person, who is left out there. */
export function writeTimelineTitle(event: PersonEvent): string {
  const { name, owners, type } = event
  if (name !== null) return name
  if (owners.length === 0 || isOwnBirthOrDeath(event)) return type.name
  const names = owners.map(({ first_name, last_name, role }) =>
    writePersonName(first_name, last_name, role ?? undefined)
  )
  return `${type.name}: ${names.join(", ")}`
}

/** It is never named after a twin. */
export const isOwnBirthOrDeath = ({ role, type }: PersonEvent) =>
  role === "own" && (type.key === "birth" || type.key === "death")