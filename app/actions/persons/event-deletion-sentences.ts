import {
  type EventDeletion,
  type EventRestoration,
} from "../../data/event-deletion.server.ts"
import { type EventRecord } from "../../data/event-record.server.ts"
import { type LifeEventKey } from "../../data/life-events.server.ts"
import { chooseWording, type Message } from "../../utils/message.ts"
import { writeBoundCount } from "../../utils/public/count-text.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { tellEvent } from "./event-title.ts"
import { toEventLinkId } from "./person-timeline.tsx"

/*
 * What the question before an event is deleted says of the persons and of the texts (15m), and the
 * messages after it is deleted and brought back (15n).
 */

/** Everybody whose timeline loses the event, by what it is to them. Nobody is only counted. */
export function writeLinked(
  { ownerIds, relatedIds, unplacedIds }: EventRecord,
  persons: PersonChoice[]
): { label: string; names: string }[] {
  return [
    { ids: ownerIds, label: "Čí je to událost" },
    { ids: relatedIds, label: "S kým jen souvisí" },
    { ids: unplacedIds, label: "Bez zařazení" },
  ]
    .filter(({ ids }) => ids.length > 0)
    .map(({ ids, label }) => ({ label, names: listNames(ids, persons) }))
}

/**
 * What else goes with the event, in the order it matters in.
 *
 * @returns `isText` is what somebody wrote, however long it is.
 */
export function writeChanges(
  { description, note, ownerIds, type }: EventRecord,
  persons: PersonChoice[]
): { isText?: boolean; label: string; text: string }[] {
  const changes = []
  if (description !== null) {
    changes.push({ isText: true, label: "Smaže se i popis", text: description })
  }
  if (note !== null) {
    changes.push({ isText: true, label: "Smaže se i poznámka", text: note })
  }
  const { key } = type
  if ((key === "birth" || key === "death") && ownerIds.length > 0) {
    const isOne = ownerIds.length === 1
    const names = listNames(ownerIds, persons)
    const advice = isOne
      ? "Pokud žije, po smazání zapni „Žijící“ ve formuláři „Upravit osobu“."
      : "Pokud někdo z nich žije, po smazání u něj zapni „Žijící“ ve formuláři „Upravit osobu“."
    changes.push({
      label: `Bez zapsaného vlastního ${LIFE_EVENTS[key]} ${isOne ? "zůstane" : "zůstanou"}`,
      text: key === "death" ? `${names}. ${advice}` : names,
    })
  }
  return changes
}

/** The same in every case the sentences need. */
const LIFE_EVENTS: Record<LifeEventKey, string> = {
  birth: "narození",
  death: "úmrtí",
}

const listNames = (ids: string[], persons: PersonChoice[]) =>
  persons
    .filter(({ id }) => ids.includes(id))
    .map(({ firstName, lastName, role }) =>
      writePersonName(firstName, lastName, role ?? undefined)
    )
    .join(", ")

/** _Událost_ is said, because _Smazáno — Úmrtí: Josef Novotný_ would read as if he were gone. */
export const writeDeletedEvent = (event: EventDeletion["event"]) =>
  tellEvent("Smazáno — událost", event)

/**
 * Says whether the event is back, and when it is not, why (15n). That the deletion is final by now is
 * `TOO_LATE`.
 *
 * @param path What to post to again, when what is in the way can be corrected.
 */
export function writeEventRestoration(
  restoration: EventRestoration,
  path: string
): Message {
  switch (restoration.outcome) {
    case "returned": {
      const { event, missing } = restoration
      return {
        ...(missing.count > 0 && { notes: [{ text: writeMissing(missing) }] }),
        text: tellEvent("Vráceno — událost", event),
        tone: "info",
      }
    }
    case "nobody":
      return {
        text: "Událost se nevrátila. V archivu už není nikdo z osob připojených k události.",
        tone: "danger",
      }
    case "refused":
      return {
        action: {
          focusId: toEventLinkId(restoration.eventId),
          label: "Zkusit znovu",
          path,
        },
        notes: [
          {
            text: "Nech tuhle stránku otevřenou. Pokud je potřeba údaje opravit, udělej to v jiném okně. Pak tady stiskni „Zkusit znovu“. Máš na to hodinu od smazání události.",
          },
        ],
        text: writeRefusal(restoration),
        tone: "danger",
      }
  }
}

function writeMissing({
  count,
  names,
}: {
  count: number
  names: string[]
}): string {
  const people = writeBoundCount(count, ["osoba", "osoby", "osob"])
  const isKnown = names.length === count
  if (count === 1) {
    return chooseWording([
      ...(isKnown ? [`Chybí osoba ${names[0]}, která už v archivu není.`] : []),
      `Chybí ${people}, která už v archivu není.`,
    ])
  }
  const sentence = `Chybí ${people}, které už v archivu nejsou`
  return chooseWording([
    ...(isKnown ? [`${sentence}: ${names.join(", ")}.`] : []),
    `${sentence}.`,
  ])
}

/** Both reasons are always said. The names of the longer list give way first, then those of the other. */
function writeRefusal({
  key,
  living,
  repeated,
}: Extract<EventRestoration, { outcome: "refused" }>): string {
  const isRepeatedLonger = repeated.length >= living.length
  const write = (hasRepeatedNames: boolean, hasLivingNames: boolean) =>
    [
      "Událost se nevrátila.",
      repeated.length > 0 && writeRepeated(repeated, key, hasRepeatedNames),
      living.length > 0 && writeLiving(living, hasLivingNames),
    ]
      .filter(Boolean)
      .join(" ")
  return chooseWording([
    write(true, true),
    write(!isRepeatedLonger, isRepeatedLonger),
    write(false, false),
  ])
}

function writeRepeated(
  names: string[],
  key: LifeEventKey,
  hasNames: boolean
): string {
  const { length } = names
  const what = LIFE_EVENTS[key]
  if (hasNames) {
    const verb = length === 1 ? "už má" : "už mají"
    return `${joinNames(names)} ${verb} v archivu jiné vlastní ${what}.`
  }
  const verb = length >= 2 && length <= 4 ? "mají" : "má"
  const people = writeBoundCount(length, ["osoba", "osoby", "osob"])
  return `Jiné vlastní ${what} už ${verb} v archivu ${people}.`
}

function writeLiving(names: string[], hasNames: boolean): string {
  const whose = hasNames
    ? `${names.length === 1 ? "osoby" : "osob"} ${joinNames(names)}`
    : writeBoundCount(names.length, ["osoby", "osob", "osob"])
  return `U ${whose} je teď zapnuté „Žijící“.`
}

/** _Karel Malý, Jan Malý a Rozálie Malá_ */
const joinNames = (names: string[]) =>
  [names.slice(0, -1).join(", "), names.at(-1)].filter(Boolean).join(" a ")