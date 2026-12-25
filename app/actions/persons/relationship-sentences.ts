import { type Gender } from "../../data/genders.ts"
import { type Refusal } from "../../data/relationship-refusal.server.ts"
import { writeCount } from "../../utils/public/count-text.ts"
import { writeDateSpan } from "../../utils/public/date-text.ts"
import { type RelationshipType } from "../../utils/public/relationship-types.ts"
import { writeRelationship } from "../../utils/public/relationship-words.ts"
import { type RelationshipNote } from "../../utils/relationship-notes.ts"
import { type RelationshipWarning } from "../../utils/relationship-warnings.ts"
import { ROLE_LABELS, toFormRole } from "./public/relationship-role.ts"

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
  const advice = `Vyber jinou osobu, nebo změň volbu „${ROLE_LABELS[toFormRole(type)]}“ a vyber osobu znovu.`
  if (refusal.isDerived) {
    return `Vztah se neuložil. ${relative.name} a ${personName} už mají v archivu společného rodiče. Sourozence pak archiv odvodí sám. ${advice}`
  }
  const known = `${relative.name}, ${writeRelationship(refusal.type, relative.gender, personName)}`
  return refusal.type === type
    ? `Vztah se neuložil, v archivu už je: ${known}. ${advice}`
    : `Vztah se neuložil. V archivu už je jiný vztah partnerů: ${known}. Mezi stejnými osobami jde zapsat jen jeden. ${advice}`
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
      const { length } = warning.knownParentIds
      if (length === 2) return "Dítě už má zapsané dva rodiče"
      return `Dítě už má ${length < 5 ? "zapsané" : "zapsaných"} ${writeCount(length, ["rodič", "rodiče", "rodičů"])}`
    }
  }
}

/** Only two whole dates give an age. From others it is known how much it was at most, or at least. */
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
    case "new-siblings": {
      const { siblingIds } = note
      const siblings =
        siblingIds.length === 1
          ? `dalšího sourozence: ${nameOf(siblingIds[0]!)}`
          : writeCount(siblingIds.length, [
              "další sourozenec",
              "další sourozence",
              "dalších sourozenců",
            ])
      return `Archiv odvodil pro osobu ${nameOf(note.childId)} ${siblings}. Mají společného rodiče.`
    }
    case "long-life":
      return `Osoba ${nameOf(note.personId)} je označená jako žijící, narození ${writeDateSpan(note.birth)}. Zkontroluj, jestli to platí.`
  }
}