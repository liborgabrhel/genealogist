import { clientEntry, css, type Handle, ref } from "remix/component"

import { PersonAbsence } from "../../../ui/public/person-absence/component.tsx"
import { PersonPicker } from "../../../ui/public/person-picker/component.tsx"
import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import { writePersonName } from "../../../utils/public/person-name.ts"
import { RelationshipPreview } from "./relationship-preview.tsx"
import {
  RELATIONSHIP_ROLES,
  type RelationshipRole,
  ROLE_LABELS,
  toRole,
} from "./relationship-role.ts"
import { OMISSIONS, RELATIVE_REQUIRED } from "./relative-sentences.ts"

type Answers = { partnership: string; relative: string; role: string }

type Props = {
  /** What the form came with. The role and the kind of a partner are controls of the form around. */
  defaultAnswers: Answers
  errors?: string[]
  /** The ids of those who cannot be this to the person. */
  omittedIds: Record<RelationshipRole, string[]>
  /** Whom the relationship is added to. */
  person: PersonChoice
  /** Everybody else. */
  persons: PersonChoice[]
  previewId: string
}

const LABEL = "Druhá osoba"

const partsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-4)",
})

const nobodyStyle = css({
  display: "grid",
  gap: "var(--space-1)",
  "& > span": { color: "var(--text-secondary)", font: "var(--type-label)" },
})

/**
 * The other person of a relationship and what will be saved (14a). It offers those who fit the role the
 * form has now and asks the server nothing. Without a script everybody is offered, and the save refuses.
 */
export const RelatedPerson = clientEntry(
  import.meta.url,
  function RelatedPerson(handle: Handle<Props>) {
    let parts: HTMLElement
    let answers = handle.props.defaultAnswers
    /** Whether the answers are those of the page, so that somebody can be left out by them. */
    let isRead = false

    function readForm(form: HTMLFormElement) {
      const values = new FormData(form)
      const read = (name: keyof Answers) => String(values.get(name) ?? "")
      answers = {
        partnership: read("partnership"),
        relative: read("relative"),
        role: read("role"),
      }
      isRead = true
      void handle.update()
    }

    /**
     * The browser asks for the kind of a partner in its turn, before the person. The page itself cannot
     * require it: without a script it would stop the form at any other role. A new page takes it off.
     */
    function requirePartnership(signal: AbortSignal) {
      if (signal.aborted) return
      const kinds = parts
        .closest("form")!
        .querySelectorAll<HTMLInputElement>('[name="partnership"]')
      for (const kind of kinds) kind.required = answers.role === "partner"
    }

    handle.queueTask((signal) => {
      if (signal.aborted) return
      const form = parts.closest("form")!
      form.addEventListener("change", () => readForm(form), {
        signal: handle.signal,
      })
      // The form cannot be sent without a person, and the field that would say so is not in sight.
      parts.addEventListener(
        "invalid",
        ({ target }) => {
          if (target instanceof Element && target.closest("[hidden]")) {
            form.querySelector<HTMLElement>('[name="role"]:checked')?.focus()
          }
        },
        { capture: true, signal: handle.signal }
      )
      readForm(form)
    })

    return () => {
      const { defaultAnswers, errors, person, persons, previewId } =
        handle.props
      const { partnership, relative } = answers
      const role = toRole(answers.role)
      const omittedIds = isRead
        ? findOmitted(role, handle.props)
        : new Set<string>()
      const offered = persons.filter(({ id }) => !omittedIds.has(id))
      const isNobodyLeft = role !== undefined && offered.length === 0
      const personName = writePersonName(person.firstName, person.lastName)
      handle.queueTask(requirePartnership)

      return (
        <div mix={[partsStyle, ref((node) => (parts = node as HTMLElement))]}>
          <div>
            {/* It stays, because it remembers whom to give back at another role. */}
            <div hidden={isNobodyLeft}>
              <PersonPicker
                isRequired
                isSingle
                defaultIds={
                  defaultAnswers.relative === ""
                    ? []
                    : [defaultAnswers.relative]
                }
                errors={errors}
                label={LABEL}
                name="relative"
                omission={
                  role && {
                    persons: persons.filter(({ id }) => omittedIds.has(id)),
                    sentence: OMISSIONS[role],
                  }
                }
                persons={offered}
                requiredError={RELATIVE_REQUIRED}
                subject={{
                  persons: [person],
                  sentence: `Osoba ${personName} v nabídce není, protože k ní přidáváš vztah.`,
                }}
              />
            </div>
            <div role="status">
              {isNobodyLeft && (
                <div mix={nobodyStyle}>
                  <span>{LABEL}</span>
                  <PersonAbsence>
                    <strong>
                      Pro volbu „{ROLE_LABELS[role]}“ není koho vybrat
                    </strong>
                    {OMISSIONS[role]} Změň volbu „{ROLE_LABELS[role]}“, nebo
                    zavři dialog a přidej osobu ze seznamu osob.
                  </PersonAbsence>
                </div>
              )}
            </div>
          </div>
          <RelationshipPreview
            id={previewId}
            isNobodyLeft={isNobodyLeft}
            partnership={partnership}
            person={person}
            relative={offered.find(({ id }) => id === relative)}
            role={answers.role}
          />
        </div>
      )
    }
  }
)

/** Those who cannot be chosen: at a role those who do not fit it, before one those who fit none. */
function findOmitted(
  role: RelationshipRole | undefined,
  { omittedIds, persons }: Props
): Set<string> {
  if (role !== undefined) return new Set(omittedIds[role])
  return new Set(
    persons
      .map(({ id }) => id)
      .filter((id) =>
        RELATIONSHIP_ROLES.every((each) => omittedIds[each].includes(id))
      )
  )
}