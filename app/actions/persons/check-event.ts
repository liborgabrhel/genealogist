import { type Database, inList } from "remix/data-table"

import { type EventRecord } from "../../data/event-record.server.ts"
import { findEventType, listEventTypes } from "../../data/event-types.server.ts"
import { type LifeEventKey } from "../../data/life-events.server.ts"
import { type NewEvent } from "../../data/new-event.server.ts"
import { findLives, type LifeEvent } from "../../data/person-lives.server.ts"
import { findPersonRoles } from "../../data/person-roles.server.ts"
import { persons } from "../../data/tables.ts"
import { describeDate } from "../../utils/describe-date.ts"
import { type FieldErrors } from "../../utils/form-values.ts"
import { isDeathBeforeBirth } from "../../utils/partial-date.ts"
import { writeDateSpan } from "../../utils/public/date-text.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { writeEarlyDeath, writeLateBirth } from "./life-event-sentences.ts"
import { toPlacementName } from "./public/event-placement.ts"

/**
 * What is wrong with an event that only the database can tell, for everybody whose it is: a second birth
 * or death of their own, and a death that is certain to come before the birth.
 *
 * @param placedIds Those whom the form that corrects the event asks about one by one, beside whom it says
 * what is wrong with the answer.
 * @param recorded The event as the archive has it, when it is being corrected. It does not count, nor is
 * judged again what the correction leaves as it is.
 * @returns `undefined` when one of the persons is not in the archive any more.
 */
export async function checkEvent(
  database: Database,
  { date, ownerIds, relatedIds, type }: NewEvent,
  {
    placedIds = [],
    recorded,
  }: { placedIds?: string[]; recorded?: EventRecord } = {}
): Promise<FieldErrors | undefined> {
  const ids = [...ownerIds, ...relatedIds]
  const people = await database.query(persons).where(inList("id", ids)).all()
  const peopleById = new Map(people.map((person) => [person.id, person]))
  if (ids.some((id) => !peopleById.has(id))) return undefined

  const errors: FieldErrors = {}
  const roles = await findPersonRoles(database, ids)
  const nameOf = (id: string) => {
    const { first_name, last_name } = peopleById.get(id)!
    return writePersonName(first_name, last_name, roles.get(id))
  }
  const twice = relatedIds.filter((id) => ownerIds.includes(id))
  if (twice.length > 0) {
    errors["related"] = twice.map(
      (id) => `Osoba ${nameOf(id)} je v obou polích. Nech ji jen v jednom.`
    )
  }

  const key = findEventType(await listEventTypes(database), type)?.key
  if (key !== "birth" && key !== "death") return errors
  const lives = await findLives(database, ownerIds, recorded?.id)
  const isDateKept =
    recorded !== undefined &&
    writeDateSpan(recorded.date) === writeDateSpan(date)
  for (const id of ownerIds) {
    const life = lives.get(id)!
    const name = nameOf(id)
    const isOwnerKept =
      recorded?.type.key === key && recorded.ownerIds.includes(id)
    const other = life[key]
    if (other !== null && !isOwnerKept) {
      const isPlaced = placedIds.includes(id)
      ;(errors[isPlaced ? toPlacementName(id) : "owners"] ??= []).push(
        `${writeRepeated(key, name, other)} ${isPlaced ? PLACE_AS_RELATED : MOVE_TO_RELATED}`
      )
      continue
    }
    if (isOwnerKept && isDateKept) continue
    if (key === "birth") {
      if (life.death && isDeathBeforeBirth(date, life.death.date)) {
        ;(errors["date"] ??= []).push(writeLateBirth(name, life.death.date))
      }
    } else if (life.birth && isDeathBeforeBirth(life.birth.date, date)) {
      ;(errors["date"] ??= []).push(writeEarlyDeath(name, life.birth.date))
    }
  }
  return errors
}

const REPEATED: Record<LifeEventKey, string> = {
  birth: "vlastní narození",
  death: "vlastní úmrtí",
}

function writeRepeated(
  key: LifeEventKey,
  name: string,
  { date, place }: LifeEvent
): string {
  const { spoken, text } = describeDate(date)
  const facts = [spoken ?? text, place].filter((fact) => fact !== null)
  return `Osoba ${name} už má ${REPEATED[key]} (${facts.join(", ")}).`
}

/* What to do about it, in the field where they were chosen and beside their own answer (15h, 15k). */
const MOVE_TO_RELATED =
  "Pokud s touhle událostí jen souvisí, vyber ji v poli „S kým jen souvisí“. Datum můžeš opravit ve formuláři „Upravit osobu“."
const PLACE_AS_RELATED =
  "Pokud s touhle událostí jen souvisí, zvol „Související událost“."