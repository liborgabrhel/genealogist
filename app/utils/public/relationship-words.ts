import { type PersonChoice } from "./person-choice.ts"
import { type Kinship } from "./relationship-types.ts"

/** What a person is to another, by their sex. */
const WORDS: Record<Kinship, Record<"male" | "female" | "unstated", string>> = {
  parent: { male: "otec", female: "matka", unstated: "rodič" },
  child: { male: "syn", female: "dcera", unstated: "dítě" },
  spouse: { male: "manžel", female: "manželka", unstated: "v manželství" },
  "ex-spouse": {
    male: "bývalý manžel",
    female: "bývalá manželka",
    unstated: "dříve v manželství",
  },
  partner: {
    male: "partner",
    female: "partnerka",
    unstated: "v partnerském vztahu",
  },
  "ex-partner": {
    male: "bývalý partner",
    female: "bývalá partnerka",
    unstated: "dříve v partnerském vztahu",
  },
  "step-parent": {
    male: "nevlastní otec",
    female: "nevlastní matka",
    unstated: "nevlastní rodič",
  },
  "step-child": {
    male: "nevlastní syn",
    female: "nevlastní dcera",
    unstated: "nevlastní dítě",
  },
  sibling: { male: "bratr", female: "sestra", unstated: "sourozenec" },
  "half-sibling": {
    male: "polorodý bratr",
    female: "polorodá sestra",
    unstated: "polorodý sourozenec",
  },
  "step-sibling": {
    male: "nevlastní bratr",
    female: "nevlastní sestra",
    unstated: "nevlastní sourozenec",
  },
}

const PARTNERS = new Set<Kinship>([
  "spouse",
  "ex-spouse",
  "partner",
  "ex-partner",
])

/** The word alone, _otec_, where it is plain whom they are it to (13f). */
export function nameRelationship(
  type: Kinship,
  gender: PersonChoice["gender"]
): string {
  return WORDS[type][gender ?? "unstated"]
}

/** Says what somebody is to another person, whose name stays undeclined, _otec osoby Alois Malý_ (12p). */
export function writeRelationship(
  type: Kinship,
  gender: PersonChoice["gender"],
  relativeName: string
): string {
  // A partner whose sex is not stated has no noun, only what they are in with the other.
  const isIn = gender === null && PARTNERS.has(type)
  return `${nameRelationship(type, gender)} ${isIn ? "s osobou" : "osoby"} ${relativeName}`
}