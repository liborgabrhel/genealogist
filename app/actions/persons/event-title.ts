import { type EventRecord } from "../../data/event-record.server.ts"
import { type EventSummary } from "../../data/event-summary.server.ts"
import { type PersonEvent } from "../../data/person-events.server.ts"
import { chooseWording } from "../../utils/message.ts"
import { writeCount } from "../../utils/public/count-text.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { writePersonName } from "../../utils/public/person-name.ts"

/** The title has the date after them, so the first three have to do. */
export const NAMES_IN_TITLE = 3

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
  const shown = names.slice(0, NAMES_IN_TITLE).join(", ")
  return `${type.name}: ${shown}${writeOtherNames(names.length)}`
}

/** What a title says of the persons past the last one it names, _ a 2 další_. */
export function writeOtherNames(nameCount: number): string {
  const others = nameCount - NAMES_IN_TITLE
  return others > 0
    ? ` a ${writeCount(others, ["další", "další", "dalších"])}`
    : ""
}

/**
 * What a message says happened to an event: by its own name, however long it is, or by its type and
 * whose it is.
 */
export function tellEvent(
  start: string,
  { name, owners, typeName }: Pick<EventSummary, "name" | "owners" | "typeName">
): string {
  if (name !== null) return `${start} ${name}`
  const short = `${start} ${typeName}`
  const names = owners.map((owner) => owner.name).join(", ")
  return names === "" ? short : chooseWording([`${short}: ${names}`, short])
}

/** The same as in the form on the timeline of a person, who is left out there. */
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