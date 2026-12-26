import { type Gender } from "../../data/genders.ts"
import { type Refusal } from "../../data/relationship-refusal.server.ts"
import { chooseWording } from "../../utils/message.ts"
import { writeCount } from "../../utils/public/count-text.ts"
import { writeDateSpan } from "../../utils/public/date-text.ts"
import {
  type RelationshipType,
  SIBLING_KINDS,
  type SiblingKind,
  toWrittenType,
} from "../../utils/public/relationship-types.ts"
import { writeRelationship } from "../../utils/public/relationship-words.ts"
import {
  type RelationshipNote,
  type SiblingsByKind,
} from "../../utils/relationship-notes.ts"
import { type RelationshipWarning } from "../../utils/relationship-warnings.ts"
import {
  type RelationshipRole,
  ROLE_LABELS,
  toFormRole,
} from "./public/relationship-role.ts"
import { countGainedSiblings, nameGainedSibling } from "./sibling-counts.ts"

/*
 * What the checks of a relationship say (14c): why it is refused, what is unlikely about it and what
 * follows from it once it is saved. The names stay undeclined and the sex may not be known.
 */

type Pair = {
  personName: string
  relative: { gender: Gender | null; name: string }
  /** What the relative was to become to the person. */
  type: RelationshipType
}

/** Why the two cannot be that to each other, with what to do about it (14l). */
export function writeRefusal(
  refusal: Exclude<Refusal, { reason: "cycle" }>,
  { personName, relative, type }: Pair
): string {
  if (refusal.reason === "self") {
    return `Vztah se neuložil. Osoba ${personName} nemůže mít vztah sama k sobě. Vyber jinou osobu.`
  }
  const choice = `nebo změň volbu „${ROLE_LABELS[toFormRole(type)]}“ a vyber osobu znovu.`
  if (refusal.reason === "step-sibling") {
    return `Vztah se neuložil. ${writeStepSibling(relative, personName)} Jinak vyber jinou osobu, ${choice}`
  }
  const advice = `Vyber jinou osobu, ${choice}`
  if (refusal.isDerived) {
    return `Vztah se neuložil. ${relative.name} a ${personName} už mají v archivu společného rodiče. Sourozence pak archiv odvodí sám. ${advice}`
  }
  const known = `${relative.name}, ${writeRelationship(refusal.type, relative.gender, personName)}`
  return toWrittenType(refusal.type) === type
    ? `Vztah se neuložil, v archivu už je: ${known}. ${advice}`
    : `Vztah se neuložil. V archivu už je jiný vztah partnerů: ${known}. Mezi stejnými osobami jde zapsat jen jeden. ${advice}`
}

/** The same when the relationship was to become that, and stays what it was (14w). */
export function writeChangeRefusal(
  refusal: Exclude<Refusal, { reason: "cycle" | "self" }>,
  { personName, relative, type }: Pair
): string {
  const start = "Změna se neuložila. Platí původní volba."
  if (refusal.reason === "step-sibling") {
    return `${start} ${writeStepSibling(relative, personName)}`
  }
  if (refusal.isDerived) {
    return `${start} ${relative.name} a ${personName} už mají v archivu společného rodiče. Archiv je proto jako sourozence odvodí sám.`
  }
  const known = `${relative.name}, ${writeRelationship(refusal.type, relative.gender, personName)}`
  return toWrittenType(refusal.type) === type
    ? `${start} Tenhle vztah už v archivu je: ${known}.`
    : `${start} Mezi těmito osobami může být jen jeden vztah partnerů. V archivu už je: ${known}.`
}

/** What to do when the archive knows of no parent the two share, and they do share one. */
const SHARED_PARENT_ADVICE =
  "Pokud mají společného rodiče, doplň chybějící vztah k němu."

function writeStepSibling(
  { gender, name }: Pair["relative"],
  personName: string
): string {
  const relationship = writeRelationship("step-sibling", gender, personName)
  return `Podle rodičů je ${name} ${relationship}. ${SHARED_PARENT_ADVICE}`
}

/** Why a role cannot be chosen, under the options where it is one (14w). */
export function writeRoleRefusal(
  role: RelationshipRole,
  refusal: Exclude<Refusal, { reason: "self" }>,
  { personName, relative }: Pick<Pair, "personName" | "relative">
): string {
  const label = `„${ROLE_LABELS[role]}“:`
  if (refusal.reason === "cycle") {
    const known = role === "parent" ? "potomkem" : "předkem"
    return `${label} ${relative.name} je v archivu ${known} osoby ${personName}.`
  }
  if (refusal.reason === "step-sibling") {
    return `${label} Podle rodičů jsou to nevlastní sourozenci. ${SHARED_PARENT_ADVICE}`
  }
  if (refusal.isDerived) {
    return `${label} Obě osoby už mají v archivu společného rodiče.`
  }
  return role === "partner"
    ? `${label} Tyhle dvě osoby už mají v archivu jiný vztah partnerů.`
    : `${label} Tenhle vztah už v archivu je.`
}

/** Why a parent or a child would close a circle, over the line that shows it (14d). */
export function writeCircle({ personName, relative, type }: Pair): string {
  const [known, asked] =
    type === "parent" ? ["potomkem", "rodičem"] : ["předkem", "dítětem"]
  return `${relative.name} je v archivu ${known} osoby ${personName}, a nemůže tedy být i jejím ${asked}. Každá další osoba je dítětem té nad ní.`
}

/** What is unlikely, in one line (14k). */
export function writeWarning(warning: RelationshipWarning): string {
  switch (warning.kind) {
    case "younger-parent":
      return "Podle dat narození je rodič mladší než dítě"
    case "young-parent":
      return writeParentAge(warning.ages.highest, warning.ages, "nejvýš ")
    case "old-parent":
      return writeParentAge(warning.ages.lowest, warning.ages, "aspoň ")
    case "third-parent": {
      const { length } = warning.knownParents
      if (length === 2) return "Dítě už má zapsané dva rodiče"
      return `Dítě už má ${length < 5 ? "zapsané" : "zapsaných"} ${writeCount(length, ["rodič", "rodiče", "rodičů"])}`
    }
  }
}

/** When the dates leave more ages open, it says how much it was at most, or at least. */
function writeParentAge(
  age: number,
  { highest, lowest }: { highest: number; lowest: number },
  bound: string
): string {
  // True as well when nobody can say which of the two was born first.
  if (age === 0) return "Rodiči nebyl při narození dítěte ani rok"
  const verb = age === 1 ? "byl" : age < 5 ? "byly" : "bylo"
  const limit = lowest === highest ? "" : bound
  return `Rodiči ${verb} při narození dítěte ${limit}${writeCount(age, ["rok", "roky", "let"])}`
}

/** What is worth knowing about a saved relationship (14m). */
export function writeNote(
  note: RelationshipNote,
  nameOf: (personId: string) => string
): string {
  switch (note.kind) {
    case "missing-wedding":
      return "K oběma osobám zatím není připojená společná událost Sňatek."
    case "new-siblings":
      return writeNewSiblings(note.siblings, nameOf(note.childId), nameOf)
    case "doubtful-siblings":
      return writeDoubtfulSiblings(
        note.siblingIds.map(nameOf),
        nameOf(note.childId)
      )
    case "long-life":
      return `Osoba ${nameOf(note.personId)} je označená jako žijící, narození ${writeDateSpan(note.birth)}. Zkontroluj, jestli to platí.`
  }
}

/** Why the archive takes the only new one for a sibling of that kind. */
const SIBLING_REASONS: Record<SiblingKind, string> = {
  sibling: "Mají společného rodiče.",
  "half-sibling": "V archivu mají jen jednoho společného rodiče.",
  "step-sibling": "Rodič jedné osoby je nevlastním rodičem druhé.",
}

function writeNewSiblings(
  siblings: SiblingsByKind,
  childName: string,
  nameOf: (personId: string) => string
): string {
  const everybody = SIBLING_KINDS.flatMap((kind) =>
    siblings[kind].map((id) => ({ id, kind }))
  )
  const counts = countGainedSiblings(siblings)
  const start = `Archiv odvodil pro osobu ${childName}`
  const [first] = everybody
  const isSharing = siblings.sibling.length === everybody.length
  return chooseWording([
    ...(everybody.length === 1 && first !== undefined
      ? [
          `${start} ${nameGainedSibling(first.kind)}: ${nameOf(first.id)}. ${SIBLING_REASONS[first.kind]}`,
        ]
      : []),
    ...(isSharing ? [`${start} ${counts}. ${SIBLING_REASONS.sibling}`] : []),
    `${start} ${counts}.`,
    `Archiv odvodil ${counts}.`,
  ])
}

/** Somebody's word against the parents, which only the reader can settle (14aa). */
function writeDoubtfulSiblings(names: string[], childName: string): string {
  const { length } = names
  const siblings = writeCount(length, [
    "zapsaného sourozence",
    "zapsané sourozence",
    "zapsaných sourozenců",
  ])
  const doubt = `Podle rodičů ${length === 1 ? "je nevlastní" : "jsou nevlastní"}.`
  return chooseWording([
    ...(length === 1
      ? [
          `U osoby ${childName} je zapsaný sourozenec: ${names[0]}. Podle rodičů je ale nevlastní. Zkontroluj, co platí.`,
        ]
      : []),
    `Zkontroluj ${siblings} u osoby ${childName}. ${doubt}`,
    `Zkontroluj ${siblings}. ${doubt}`,
  ])
}