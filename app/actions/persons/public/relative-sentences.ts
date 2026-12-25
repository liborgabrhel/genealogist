import { type RelationshipRole } from "./relationship-role.ts"

/** What the choice of the other person says when nobody is chosen, and the preview until then (14h). */
export const RELATIVE_REQUIRED = "Vyber druhou osobu."

/** The same for the kind of a partner. */
export const PARTNERSHIP_REQUIRED = "Vyber, o jaký vztah jde."

/** Whom each role leaves out of the choice of the other person, as `findFittingRoles()` does (14g). */
export const OMISSIONS: Record<RelationshipRole, string> = {
  parent: "Nabídka vynechává už zapsané rodiče a všechny potomky.",
  child: "Nabídka vynechává už zapsané děti a všechny předky.",
  partner: "Nabídka vynechává všechny už zapsané partnery včetně bývalých.",
  sibling:
    "Nabídka vynechává zapsané sourozence i osoby se společným rodičem v archivu.",
  "step-parent": "Nabídka vynechává už zapsané nevlastní rodiče.",
  "step-child": "Nabídka vynechává už zapsané nevlastní děti.",
}