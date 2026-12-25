import {
  type PersonName,
  type Restoration,
} from "../../data/person-deletion.server.ts"
import { MAX_TEXT_LENGTH, type Message } from "../../utils/message.ts"
import { writeBoundCount } from "../../utils/public/count-text.ts"
import { writePersonName } from "../../utils/public/person-name.ts"

/** Says what came back and what did not (12s). `null` is a deletion that is final by now. */
export function writeRestoration(restoration: Restoration | null): Message {
  if (restoration === null) {
    return { text: "Smazání už nejde vrátit.", tone: "danger" }
  }
  const { missingLinks, missingRelationships, person } = restoration
  const text = `Vráceno — osoba ${writeName(person)}`
  if (missingLinks === 0 && missingRelationships === 0) {
    return { text, tone: "info" }
  }

  // What is missing has to be there whole, so the names give way to it.
  const sentences = [
    ...writeMissingRelationships(restoration).map((relationships) =>
      [`${text}.`, relationships, writeMissingLinks(restoration)]
        .filter(Boolean)
        .join(" ")
    ),
    `Osoba je zpátky v archivu. Chybí ${writeLosses(restoration)}.`,
  ]
  return {
    text: sentences.find(
      (sentence) => [...sentence].length <= MAX_TEXT_LENGTH
    )!,
    // The only tone that stays until it is closed, and somebody may want to write the rest down again.
    tone: "danger",
  }
}

/** The same sentence with fewer and fewer names. */
function writeMissingRelationships({
  missingRelationships,
  missingRelatives,
  unnamedRelatives,
}: Restoration): string[] {
  if (missingRelationships === 0) return [""]
  const count = writeRelationshipCount(missingRelationships)
  const names = missingRelatives.map(writeName)
  if (names.length + unnamedRelatives === 1) {
    return [...names.map((name) => ` ${name}`), ""].map(
      (name) => `Chybí ${count} k osobě${name}, která už v archivu není.`
    )
  }
  const sentence = `Chybí ${count} k osobám, které už v archivu nejsou`
  const lists = names.map((_, index) => {
    const listed = names.slice(0, names.length - index).join(", ")
    const others = index + unnamedRelatives
    return others === 0
      ? listed
      : `${listed} a ${writeBoundCount(others, ["další", "další", "dalších"])}`
  })
  return [...lists.map((list) => `${sentence}: ${list}.`), `${sentence}.`]
}

function writeMissingLinks({
  missingLinks,
  missingRelationships,
}: Restoration): string {
  if (missingLinks === 0) return ""
  const count = writeLinkCount(missingLinks)
  if (missingRelationships > 0) return `Chybí i ${count}.`
  return missingLinks === 1
    ? `Chybí ${count}, který už v archivu není.`
    : `Chybí ${count}, které už v archivu nejsou.`
}

function writeLosses({
  missingLinks,
  missingRelationships,
}: Restoration): string {
  return [
    missingRelationships > 0 && writeRelationshipCount(missingRelationships),
    missingLinks > 0 && writeLinkCount(missingLinks),
  ]
    .filter(Boolean)
    .join(" a ")
}

const writeRelationshipCount = (count: number) =>
  writeBoundCount(count, ["vztah", "vztahy", "vztahů"])

function writeLinkCount(count: number): string {
  const many = "připojení k událostem, fotkám nebo dokumentům"
  return writeBoundCount(count, [
    "připojení k události, fotce nebo dokumentu",
    many,
    many,
  ])
}

const writeName = ({ first_name, last_name }: PersonName) =>
  writePersonName(first_name, last_name)