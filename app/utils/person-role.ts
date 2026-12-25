import { type Gender } from "../data/genders.ts"
import {
  INVERSE_TYPES,
  type RelationshipType,
} from "../data/relationship-types.ts"
import { type Relatives } from "../data/relationships.server.ts"
import { writePersonName } from "./public/person-name.ts"

/** What a person is, before the name of whom they are it to, which stays undeclined (12p). */
const ROLES: Record<RelationshipType, Record<Gender | "unstated", string>> = {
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

/**
 * Describes somebody without a first name by one relative, _otec osoby Alois Malý_ (12p): the child
 * before a partner, a parent and the rest, because a father is told by his child. A relative without
 * a first name is taken only when nobody has one. `null` is somebody without a relative.
 */
export function writePersonRole(
  gender: Gender | null,
  relatives: Relatives
): string | null {
  const inOrder = [
    ...relatives.children,
    ...relatives.partners,
    ...relatives.parents,
    ...relatives.siblings,
    ...relatives.stepChildren,
    ...relatives.stepParents,
  ]
  const relative =
    inOrder.find(({ first_name }) => first_name !== null) ?? inOrder[0]
  if (relative === undefined) return null
  const role = ROLES[INVERSE_TYPES[relative.type]][gender ?? "unstated"]
  return `${role} ${writePersonName(relative.first_name, relative.last_name)}`
}