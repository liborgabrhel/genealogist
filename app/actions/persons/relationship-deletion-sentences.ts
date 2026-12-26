import {
  type DeletedRelationship,
  type RelationshipRestoration,
} from "../../data/relationship-deletion.server.ts"
import { type Relative } from "../../data/relationships.server.ts"
import { type SiblingChanges } from "../../data/sibling-changes.server.ts"
import { type PersonRow } from "../../data/tables.ts"
import { chooseWording, type Message } from "../../utils/message.ts"
import { writeBoundCount } from "../../utils/public/count-text.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import {
  type RelationshipType,
  SIBLING_KINDS,
  type SiblingKind,
  toWrittenType,
} from "../../utils/public/relationship-types.ts"
import {
  nameRelationship,
  writeRelationship,
} from "../../utils/public/relationship-words.ts"
import { toRelationshipElementId } from "./relationship-groups.ts"

/*
 * What the question before a relationship is deleted says of the rest of the archive (14x), and the
 * messages after it is deleted and brought back (14y).
 */

type People = Map<
  string,
  Pick<PersonRow, "first_name" | "gender" | "last_name">
>

/** With no more of the two than their names. */
type NamedRestoration = Omit<RelationshipRestoration, "people"> & {
  people: People
}

/** More names than that nobody would read in a question. */
const MAX_NAMES = 3

/** What the two stay to each other as it is written down, besides the relationship that is deleted. */
export function writeKeptRelationships(
  others: Relative[],
  personName: string
): string {
  const relationships = others.map(
    ({ first_name, gender, last_name, type }) =>
      `${writePersonName(first_name, last_name)}, ${writeRelationship(toWrittenType(type), gender, personName)}`
  )
  return relationships.length === 1
    ? `Zapsaný zůstane i druhý vztah: ${relationships[0]}.`
    : `Zapsané zůstanou i tyto vztahy: ${relationships.join("; ")}.`
}

const SIBLINGS: Record<SiblingKind, string> = {
  sibling: "sourozenci",
  "half-sibling": "polorodí sourozenci",
  "step-sibling": "nevlastní sourozenci",
}

/** What happens to the siblings of the child, a line for each change with whom it is about. */
export function writeSiblingChanges({
  changed,
  lost,
}: Pick<SiblingChanges, "changed" | "lost">): {
  change: string
  names: string
}[] {
  const { length } = lost
  const verb = length >= 2 && length <= 4 ? "nebudou" : "nebude"
  const count = writeBoundCount(length, ["osoba", "osoby", "osob"])
  const byKind = Map.groupBy(changed, ({ type }) => type)
  return [
    ...(length > 0
      ? [
          {
            change: `mezi sourozenci už ${verb} ${count}`,
            names: listNames(lost),
          },
        ]
      : []),
    ...SIBLING_KINDS.flatMap((kind) => {
      const siblings = byKind.get(kind)
      if (siblings === undefined) return []
      const word =
        siblings.length === 1
          ? nameRelationship(kind, siblings[0]!.gender)
          : SIBLINGS[kind]
      return [
        {
          change: `označení se změní na „${word}“`,
          names: listNames(siblings),
        },
      ]
    }),
  ]
}

function listNames(people: Relative[]): string {
  const names = people.slice(0, MAX_NAMES).map(nameOf).join(", ")
  const others = people.length - MAX_NAMES
  return others > 0
    ? `${names} a ${writeBoundCount(others, ["další", "další", "dalších"])}`
    : names
}

export function writeDeletedRelationship(
  relationship: DeletedRelationship,
  people: People
): string {
  return tellRelationship("Smazáno — vztah", relationship, people)
}

/**
 * Says whether the relationship is back, and when it is not, why (14y). That the deletion is final by
 * now is `TOO_LATE`.
 *
 * @param path What to post to again, when what is in the way can be corrected.
 */
export function writeRelationshipRestoration(
  restoration: NamedRestoration,
  path: string
): Message {
  const { id, otherType, outcome, people } = restoration
  const known = describe(restoration, restoration.type, people)
  const returned = { focusId: toRelationshipElementId(id) }
  const retry: Pick<Message, "action" | "notes"> = {
    action: { ...returned, label: "Zkusit znovu", path },
    notes: [
      {
        text: "Nech tuhle stránku otevřenou. Pokud je potřeba vztahy opravit, udělej to v jiném okně. Pak tady stiskni „Zkusit znovu“. Máš na to hodinu od smazání vztahu.",
      },
    ],
  }
  switch (outcome) {
    case "returned":
      return {
        text: tellRelationship("Vráceno — vztah", restoration, people),
        tone: "info",
      }
    case "waiting":
      return { text: writeMissing(restoration), tone: "danger" }
    case "written-again": {
      const start = "Tenhle vztah už je v archivu znovu zapsaný"
      const lost =
        restoration.note === null
          ? ""
          : " Poznámka ze smazaného vztahu se nevrátila."
      return {
        text: chooseWording([
          ...(known === undefined ? [] : [`${start}: ${known}.${lost}`]),
          `${start}.${lost}`,
        ]),
        tone: "danger",
      }
    }
    case "other-partnership": {
      const start =
        "Vztah se nevrátil. Tyhle dvě osoby už mají v archivu jiný vztah partnerů"
      const other = otherType && describe(restoration, otherType, people)
      return {
        ...retry,
        text: chooseWording([
          ...(other === undefined ? [] : [`${start}: ${other}.`]),
          `${start}.`,
        ]),
        tone: "danger",
      }
    }
    case "circle": {
      const reason =
        "Kvůli vztahům, které mezitím přibyly, by byl někdo sám sobě předkem."
      return {
        ...retry,
        text: chooseWording([
          ...(known === undefined
            ? []
            : [`Vztah se nevrátil: ${known}. ${reason}`]),
          `Vztah se nevrátil. ${reason}`,
        ]),
        tone: "danger",
      }
    }
  }
}

/** Which of the two is not in the archive. A name is left out when it would not fit, or is not known. */
function writeMissing({ missingIds, people }: NamedRestoration): string {
  const names = missingIds.flatMap((id) => {
    const person = people.get(id)
    return person === undefined ? [] : [nameOf(person)]
  })
  const isKnown = names.length === missingIds.length
  if (missingIds.length === 1) {
    return chooseWording([
      ...(isKnown
        ? [`Vztah se nevrátil. Osoba ${names[0]} už v archivu není.`]
        : []),
      "Vztah se nevrátil. Jedna z obou osob už v archivu není.",
    ])
  }
  return chooseWording([
    ...(isKnown
      ? [`Vztah se nevrátil. Osoby ${names.join(" a ")} už v archivu nejsou.`]
      : []),
    "Vztah se nevrátil. Ani jedna z obou osob už v archivu není.",
  ])
}

/** _Smazáno — vztah: Josef Novotný, otec osoby Anna Nováková_, or without the names. */
function tellRelationship(
  start: string,
  relationship: DeletedRelationship,
  people: People
): string {
  const known = describe(relationship, relationship.type, people)
  return chooseWording([
    ...(known === undefined ? [] : [`${start}: ${known}`]),
    start,
  ])
}

/** What the relative is to the person, or `undefined` when one of the names is not known. */
function describe(
  { personId, relativeId }: DeletedRelationship,
  type: RelationshipType,
  people: People
): string | undefined {
  const person = people.get(personId)
  const relative = people.get(relativeId)
  if (person === undefined || relative === undefined) return undefined
  return `${nameOf(relative)}, ${writeRelationship(type, relative.gender, nameOf(person))}`
}

const nameOf = ({
  first_name,
  last_name,
}: Pick<PersonRow, "first_name" | "last_name">) =>
  writePersonName(first_name, last_name)