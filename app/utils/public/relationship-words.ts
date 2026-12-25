import { type PersonChoice } from "./person-choice.ts"
import { type RelationshipType } from "./relationship-types.ts"

/** What a person is, before the name of whom they are it to, which stays undeclined (12p). */
const WORDS: Record<
  RelationshipType,
  Record<"male" | "female" | "unstated", string>
> = {
  parent: {
    male: "otec osoby",
    female: "matka osoby",
    unstated: "rodič osoby",
  },
  child: { male: "syn osoby", female: "dcera osoby", unstated: "dítě osoby" },
  spouse: {
    male: "manžel osoby",
    female: "manželka osoby",
    unstated: "v manželství s osobou",
  },
  "ex-spouse": {
    male: "bývalý manžel osoby",
    female: "bývalá manželka osoby",
    unstated: "dříve v manželství s osobou",
  },
  partner: {
    male: "partner osoby",
    female: "partnerka osoby",
    unstated: "v partnerském vztahu s osobou",
  },
  "ex-partner": {
    male: "bývalý partner osoby",
    female: "bývalá partnerka osoby",
    unstated: "dříve v partnerském vztahu s osobou",
  },
  "step-parent": {
    male: "nevlastní otec osoby",
    female: "nevlastní matka osoby",
    unstated: "nevlastní rodič osoby",
  },
  "step-child": {
    male: "nevlastní syn osoby",
    female: "nevlastní dcera osoby",
    unstated: "nevlastní dítě osoby",
  },
  sibling: {
    male: "bratr osoby",
    female: "sestra osoby",
    unstated: "sourozenec osoby",
  },
}

/** Says what somebody is to another person, _otec osoby Alois Malý_ (12p). */
export function writeRelationship(
  type: RelationshipType,
  gender: PersonChoice["gender"],
  relativeName: string
): string {
  return `${WORDS[type][gender ?? "unstated"]} ${relativeName}`
}