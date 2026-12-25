import { type DeletionSummary } from "../../data/person-deletion.server.ts"
import { writeBoundCount } from "../../utils/public/count-text.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { type RelationshipType } from "../../utils/public/relationship-types.ts"

/** A line of the question: how many, and what they are. */
export type TallyLine = { count: string; details?: string }

type Forms = [one: string, few: string, many: string]

/**
 * What the relationships are, in the order they are written (12q). A marriage is counted and not a
 * husband, because nobody may have stated the sex. A single one is named with the person after it.
 */
const RELATIONSHIPS: {
  forms: Forms
  type: RelationshipType
  /** Before the name of the only relative, which stays undeclined. */
  before: string
}[] = [
  { type: "parent", forms: ["rodič", "rodiče", "rodičů"], before: "rodič" },
  {
    type: "spouse",
    forms: ["manželství", "manželství", "manželství"],
    before: "manželství s osobou",
  },
  {
    type: "partner",
    forms: ["partnerský vztah", "partnerské vztahy", "partnerských vztahů"],
    before: "partnerský vztah s osobou",
  },
  {
    type: "ex-spouse",
    forms: ["bývalé manželství", "bývalá manželství", "bývalých manželství"],
    before: "bývalé manželství s osobou",
  },
  {
    type: "ex-partner",
    forms: [
      "bývalý partnerský vztah",
      "bývalé partnerské vztahy",
      "bývalých partnerských vztahů",
    ],
    before: "bývalý partnerský vztah s osobou",
  },
  { type: "child", forms: ["dítě", "děti", "dětí"], before: "dítě" },
  {
    type: "sibling",
    forms: ["sourozenec", "sourozenci", "sourozenců"],
    before: "sourozenec",
  },
  {
    type: "step-parent",
    forms: ["nevlastní rodič", "nevlastní rodiče", "nevlastních rodičů"],
    before: "nevlastní rodič",
  },
  {
    type: "step-child",
    forms: ["nevlastní dítě", "nevlastní děti", "nevlastních dětí"],
    before: "nevlastní dítě",
  },
]

/** What goes with the person: _12 zapsaných vztahů: 2 rodiče, 1 manželství, 9 dětí_. */
export function writeDeleted(summary: DeletionSummary): TallyLine[] {
  const { deletedEvents, relationships } = summary
  const lines: TallyLine[] = []
  if (relationships.length > 0) {
    lines.push({
      count: writeBoundCount(relationships.length, [
        "zapsaný vztah",
        "zapsané vztahy",
        "zapsaných vztahů",
      ]),
      details: writeRelationships(relationships),
    })
  }
  if (deletedEvents.length > 0) {
    lines.push({
      count: writeBoundCount(deletedEvents.length, [
        "událost",
        "události",
        "událostí",
      ]),
      details: writeEventTypes(deletedEvents),
    })
  }
  return lines
}

/** What only loses the link to the person. */
export function writeKept(summary: DeletionSummary): TallyLine[] {
  const { documents, keptEvents, photos } = summary
  const lines: TallyLine[] = []
  if (keptEvents.length > 0) {
    lines.push({
      count: writeBoundCount(keptEvents.length, [
        "událost, ke které je připojená i jiná osoba",
        "události, ke kterým je připojená i jiná osoba",
        "událostí, ke kterým je připojená i jiná osoba",
      ]),
      details: writeEventTypes(keptEvents),
    })
  }
  const files = [
    photos > 0 && writeBoundCount(photos, ["fotka", "fotky", "fotek"]),
    documents > 0 &&
      writeBoundCount(documents, ["dokument", "dokumenty", "dokumentů"]),
  ].filter((text) => text !== false)
  if (files.length > 0) lines.push({ count: files.join(" a ") })
  return lines
}

function writeRelationships(
  relationships: DeletionSummary["relationships"]
): string {
  const [first] = relationships
  if (relationships.length === 1 && first !== undefined) {
    const { before } = RELATIONSHIPS.find(({ type }) => type === first.type)!
    return `${before} ${writePersonName(first.first_name, first.last_name)}`
  }
  const byType = Map.groupBy(relationships, ({ type }) => type)
  return RELATIONSHIPS.flatMap(({ forms, type }) => {
    const count = byType.get(type)?.length ?? 0
    return count === 0 ? [] : [writeBoundCount(count, forms)]
  }).join(", ")
}

/** Each type once, where it came first: _Narození, 3× Stěhování, Úmrtí_. */
function writeEventTypes(typeNames: string[]): string {
  return [...Map.groupBy(typeNames, (name) => name)]
    .map(([name, { length }]) =>
      length === 1 ? name : `${length}×\u00A0${name}`
    )
    .join(", ")
}