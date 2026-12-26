import { type Gender } from "../data/genders.ts"
import { type Relatives, type Sibling } from "../data/relationships.server.ts"
import { writePersonName } from "./public/person-name.ts"
import { invertKinship } from "./public/relationship-types.ts"
import { writeRelationship } from "./public/relationship-words.ts"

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
    ...relatives.siblings.toSorted(
      (first, second) => Number(isHalf(first)) - Number(isHalf(second))
    ),
    ...relatives.stepChildren,
    ...relatives.stepParents,
    ...relatives.stepSiblings,
  ]
  const relative =
    inOrder.find(({ first_name }) => first_name !== null) ?? inOrder[0]
  if (relative === undefined) return null
  return writeRelationship(
    invertKinship(relative.type),
    gender,
    writePersonName(relative.first_name, relative.last_name)
  )
}

const isHalf = ({ type }: Sibling) => type === "half-sibling"