import { type RelationshipRole } from "./relationship-role.ts"

/** What the choice of the other person says when nobody is chosen, and the preview until then (14h). */
export const RELATIVE_REQUIRED = "Vyber druhou osobu."

/** The same for the kind of a partner. */
export const PARTNERSHIP_REQUIRED = "Vyber, o jaký vztah jde."

/** The switch over the choice, by the name the sentences send to it. */
export const NEW_PERSON_LABEL = "Nová osoba"

/** The preview of a new person until they have a name. */
export const NEW_LAST_NAME_REQUIRED = "Vyplň příjmení nové osoby."

/** What the choice says when a name was typed and nobody chosen (14p). */
export const SEARCH_UNFINISHED = `Vyber osobu z nabídky, nebo zapni přepínač „${NEW_PERSON_LABEL}“.`

/** What to do about a role that leaves nobody to choose, there and in the preview (14g). */
export const writeNobodyLeftAdvice = (roleLabel: string) =>
  `Změň volbu „${roleLabel}“, nebo zapni přepínač „${NEW_PERSON_LABEL}“.`

/** Whom each role leaves out of the choice of the other person, as `findFittingRoles()` does (14g). */
export const OMISSIONS: Record<RelationshipRole, string> = {
  parent: "Nabídka vynechává už zapsané rodiče a všechny potomky.",
  child: "Nabídka vynechává už zapsané děti a všechny předky.",
  partner: "Nabídka vynechává všechny už zapsané partnery včetně bývalých.",
  sibling:
    "Nabídka vynechává zapsané sourozence, osoby se společným rodičem v archivu i ty, které archiv ukazuje jako nevlastní sourozence. Pokud mají obě osoby společného rodiče, doplň chybějící vztah k němu.",
  "step-parent": "Nabídka vynechává už zapsané nevlastní rodiče.",
  "step-child": "Nabídka vynechává už zapsané nevlastní děti.",
}