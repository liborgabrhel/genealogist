import { type FamilyTree } from "../../data/family-tree.server.ts"
import { type PersonInFamily } from "../../data/relationships.server.ts"
import { writeLifeYears } from "../../utils/public/life-years.ts"
import { type TreeView } from "./tree-view.ts"

/** What the archive does not know about somebody (11aa). */
export type Mark = "incomplete" | "parentless"

/** Who has each of the marks, whether it is shown or not. */
export type Marks = Record<Mark, Set<string>>

export function findMarks(
  people: PersonInFamily[],
  { withParents }: Pick<FamilyTree, "withParents">
): Marks {
  const findIds = (isMarked: (person: PersonInFamily) => boolean) =>
    new Set(people.filter(isMarked).map(({ id }) => id))
  return {
    incomplete: findIds(
      ({ first_name, life }) =>
        first_name === null || writeLifeYears(life).isIncomplete
    ),
    parentless: findIds(({ id }) => !withParents.has(id)),
  }
}

/** The marks somebody has in the tree as it is shown, in the order they stand in. */
export function findShownMarks(
  personId: string,
  marks: Marks,
  { isIncompleteMarked, isParentlessMarked }: TreeView
): Mark[] {
  const shown: Mark[] = [
    ...(isParentlessMarked ? ["parentless" as const] : []),
    ...(isIncompleteMarked ? ["incomplete" as const] : []),
  ]
  return shown.filter((mark) => marks[mark].has(personId))
}