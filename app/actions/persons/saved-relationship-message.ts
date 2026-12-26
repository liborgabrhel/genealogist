import { type PersonListView } from "../../data/person-list.server.ts"
import { type NewRelationship } from "../../data/relationships.server.ts"
import { routes } from "../../routes.ts"
import { chooseWording, type Message } from "../../utils/message.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { writeRelationship } from "../../utils/public/relationship-words.ts"
import { type SavedRelationship } from "./judge-relationship.ts"
import { toSearchParams } from "./persons-view.ts"
import { writeNote } from "./relationship-sentences.ts"

type Saved = Pick<SavedRelationship, "notes" | "people"> & {
  /** They were written down with the relationship. */
  isNewRelative?: boolean
  relationship: Pick<NewRelationship, "personId" | "relativeId" | "type">
}

/** Says that a relationship is saved and what follows from it (14m, 14y). */
export function describeSaved(
  { isNewRelative = false, notes, people, relationship }: Saved,
  view: PersonListView
): Message {
  const { personId, relativeId, type } = relationship
  const nameOf = (id: string) => {
    const { first_name, last_name } = people.get(id)!
    return writePersonName(first_name, last_name)
  }
  const start = isNewRelative ? "nová osoba " : ""
  const { gender } = people.get(relativeId)!
  const text = chooseWording([
    `Uloženo — ${start}${nameOf(relativeId)}, ${writeRelationship(type, gender, nameOf(personId))}`,
    "Uloženo — vztah",
  ])
  if (notes.length === 0) return { text, tone: "info" }
  return {
    text,
    notes: notes.map((note) => ({
      text: writeNote(note, nameOf),
      // The form where somebody is marked as living, and where their birth and death are.
      ...(note.kind === "long-life" && {
        link: {
          label: "Upravit osobu",
          path: routes.persons.edit.href(
            { personId: note.personId },
            { searchParams: toSearchParams(view) }
          ),
          spokenLabel: `Upravit osobu: ${nameOf(note.personId)}`,
        },
      }),
    })),
    tone: "info",
  }
}