import { type Gender } from "../data/genders.ts"
import { type Relatives } from "../data/relationships.server.ts"
import { writePersonName } from "./public/person-name.ts"
import { INVERSE_TYPES } from "./public/relationship-types.ts"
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
    ...relatives.siblings,
    ...relatives.stepChildren,
    ...relatives.stepParents,
  ]
  const relative =
    inOrder.find(({ first_name }) => first_name !== null) ?? inOrder[0]
  if (relative === undefined) return null
  return writeRelationship(
    INVERSE_TYPES[relative.type],
    gender,
    writePersonName(relative.first_name, relative.last_name)
  )
}