import { type PersonListView } from "../../data/person-list.server.ts"
import { type NewRelationship } from "../../data/relationships.server.ts"
import { routes } from "../../routes.ts"
import {
  chooseWording,
  type Message,
  type MessageNote,
} from "../../utils/message.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { writeRelationship } from "../../utils/public/relationship-words.ts"
import { type RelationshipNote } from "../../utils/relationship-notes.ts"
import { toEventPresetParams } from "./event-preset.ts"
import { type SavedRelationship } from "./judge-relationship.ts"
import { hrefToRelationships, toSearchParams } from "./persons-view.ts"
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
      link: toNoteLink(note, relationship, nameOf, view),
    })),
    tone: "info",
  }
}

/** Where what the note says can be corrected or added. */
function toNoteLink(
  note: RelationshipNote,
  { personId, relativeId }: Saved["relationship"],
  nameOf: (personId: string) => string,
  view: PersonListView
): MessageNote["link"] {
  if (note.kind === "missing-wedding") {
    return {
      label: "Přidat sňatek",
      path: routes.persons.addEvent.href(
        { personId },
        {
          searchParams: {
            ...toSearchParams(view),
            ...toEventPresetParams({
              otherOwnerId: relativeId,
              typeKey: "marriage",
            }),
          },
        }
      ),
      spokenLabel: `Přidat sňatek: ${nameOf(relativeId)}, ${nameOf(personId)}`,
    }
  }
  if (note.kind === "long-life") {
    // The form has the birth and the death, and whether they are marked as living.
    return {
      label: "Upravit osobu",
      path: routes.persons.edit.href(
        { personId: note.personId },
        { searchParams: toSearchParams(view) }
      ),
      spokenLabel: `Upravit osobu: ${nameOf(note.personId)}`,
    }
  }
  if (note.kind === "doubtful-siblings") {
    return {
      label: "Upravit vztahy",
      path: hrefToRelationships(note.childId, view),
      spokenLabel: `Upravit vztahy osoby ${nameOf(note.childId)}`,
    }
  }
  return undefined
}