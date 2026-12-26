import {
  type PersonName,
  type Restoration,
} from "../../data/person-deletion.server.ts"
import { type PersonListView } from "../../data/person-list.server.ts"
import { PARTNER_TYPES } from "../../data/relationship-refusal.server.ts"
import {
  chooseWording,
  type Message,
  type MessageNote,
} from "../../utils/message.ts"
import { writeBoundCount } from "../../utils/public/count-text.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { hrefToRelationships } from "./persons-view.ts"

/** Of a deletion that is final by now. */
export const TOO_LATE: Message = {
  text: "Smazání už nejde vrátit.",
  tone: "danger",
}

/**
 * Says what came back and what did not (12s). `null` is a deletion that is final by now.
 *
 * @param view The list on the way to which the links of the message lead.
 */
export function writeRestoration(
  restoration: Restoration | null,
  view: PersonListView
): Message {
  if (restoration === null) return TOO_LATE

  const notes = writeClashes(restoration, view)
  const { missingLinks, missingRelationships, person } = restoration
  const text = `Vráceno — osoba ${writeName(person)}`
  if (missingLinks === 0 && missingRelationships === 0) {
    return notes.length === 0
      ? { text, tone: "info" }
      : { notes, text, tone: "danger" }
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
    ...(notes.length > 0 && { notes }),
    text: chooseWording(sentences),
    // The only tone that stays until it is closed, and somebody may want to write the rest down again.
    tone: "danger",
  }
}

/** The relationships that what was written since does not let come back, by the reason. */
function writeClashes(
  { clashingRelatives, person }: Restoration,
  view: PersonListView
): MessageNote[] {
  const { circle = [], partners = [] } = Object.groupBy(
    clashingRelatives,
    ({ type }) => (PARTNER_TYPES.includes(type) ? "partners" : "circle")
  )
  const link = {
    label: "Upravit vztahy",
    path: hrefToRelationships(person.id, view),
    subject: writeName(person),
  }
  const notes: MessageNote[] = []
  if (circle.length > 0) {
    const reason =
      "Kdyby se vrátily všechny vztahy, byl by někdo sám sobě předkem."
    notes.push({
      link,
      text: chooseWording(
        writeClashing(circle).map((clashing) => `${clashing} ${reason}`)
      ),
    })
  }
  if (partners.length > 0) {
    const wordings = writeClashing(partners)
    const writeReason = (isNamed: boolean) => {
      if (partners.length > 1) {
        return "U každé dvojice už je v archivu jiný vztah partnerů."
      }
      return isNamed
        ? "Tyhle dvě osoby už mají v archivu jiný vztah partnerů."
        : "Mezi stejnými osobami už je v archivu jiný vztah partnerů."
    }
    notes.push({
      link,
      text: chooseWording(
        wordings.map(
          (clashing) =>
            `${clashing} ${writeReason(clashing !== wordings.at(-1))}`
        )
      ),
    })
  }
  return notes
}

/** How many did not come back and to whom, with fewer and fewer names. The last one has none. */
function writeClashing(relatives: Restoration["clashingRelatives"]): string[] {
  const { length } = relatives
  const verb =
    length === 1 ? "Nevrátil se" : length < 5 ? "Nevrátily se" : "Nevrátilo se"
  const count = `${verb} ${writeRelationshipCount(length)}`
  const names = [
    ...new Map(relatives.map((each) => [each.id, writeName(each)])).values(),
  ]
  const to = names.length === 1 ? "k osobě" : "k osobám:"
  return [
    ...listNames(names).map((list) => `${count} ${to} ${list}.`),
    `${count}.`,
  ]
}

/**
 * The names, then with fewer and fewer of them, down to the first.
 *
 * @param unnamed How many more there are whose names nobody knows.
 */
function listNames(names: string[], unnamed = 0): string[] {
  return names.map((_, index) => {
    const listed = names.slice(0, names.length - index).join(", ")
    const others = index + unnamed
    return others === 0
      ? listed
      : `${listed} a ${writeBoundCount(others, ["další", "další", "dalších"])}`
  })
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
  const lists = listNames(names, unnamedRelatives)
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