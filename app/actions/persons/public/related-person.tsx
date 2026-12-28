import { clientEntry, type Handle, ref } from "remix/component"

import { PersonAbsence } from "../../../ui/public/person-absence/component.tsx"
import {
  NEW_PERSON_EVENT,
  PersonPicker,
  PICKER_READY_EVENT,
} from "../../../ui/public/person-picker/component.tsx"
import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import { writePersonName } from "../../../utils/public/person-name.ts"
import { findOmitted, type OmittedIds } from "./find-omitted.ts"
import { ROLE_LABELS, toRole } from "./relationship-role.ts"
import {
  OMISSIONS,
  RELATIVE_REQUIRED,
  SEARCH_UNFINISHED,
  writeNobodyLeftAdvice,
} from "./relative-sentences.ts"
import { toRelativeSource } from "./relative-source.ts"
import { splitName } from "./split-name.ts"

type Props = {
  /** What the form came with. All but `relative` are controls of the form around. */
  defaultAnswers: { isNew: boolean; relative: string; role: string }
  errors?: string[]
  /** The search gets the focus when the form opens. */
  isFirstQuestion: boolean
  omittedIds: OmittedIds
  /** Whom the relationship is added to. */
  person: PersonChoice
  /** Everybody else. */
  persons: PersonChoice[]
}

/**
 * The other person of a relationship, chosen in the archive (14a). It offers those who fit the role the
 * form has now and asks the server nothing. Without a script everybody is offered, and the save refuses.
 * A name nobody was chosen by it carries over to the fields of a new person (14o).
 */
export const RelatedPerson = clientEntry(
  import.meta.url,
  function RelatedPerson(handle: Handle<Props>) {
    let parts: HTMLElement
    let { isNew, role: roleValue } = handle.props.defaultAnswers
    /** Whether the answers are those of the page, so that somebody can be left out by them. */
    let isRead = false

    function readForm(form: HTMLFormElement) {
      const values = new FormData(form)
      roleValue = String(values.get("role") ?? "")
      isNew =
        toRelativeSource(String(values.get("relativeSource") ?? "")) === "new"
      isRead = true
      void handle.update()
    }

    /** The switch of the person was pressed, perhaps with a name half typed. */
    function carrySearch(form: HTMLFormElement, { target }: Event) {
      if (!(target instanceof HTMLInputElement)) return
      if (target.name !== "relativeSource" || !target.checked) return
      const search = parts.querySelector<HTMLInputElement>("[role=combobox]")
      if (search?.value.trim()) fillName(form, search.value)
    }

    function startNewPerson(form: HTMLFormElement, name: string) {
      fillName(form, name)
      const source = findInput(form, "relativeSource")
      source.checked = true
      // The browser says these only of what a person did to the switch.
      for (const type of ["input", "change"]) {
        source.dispatchEvent(new Event(type, { bubbles: true }))
      }
      const firstName = findInput(form, "firstName")
      const isPhone = matchMedia("(width < 48rem)").matches
      firstName.focus({ preventScroll: isPhone })
      firstName.setSelectionRange(
        firstName.value.length,
        firstName.value.length
      )
      // Over the name stands what has just been switched, and that nothing is saved yet (14r).
      if (isPhone) source.closest("div")!.scrollIntoView({ block: "start" })
    }

    handle.queueTask((signal) => {
      if (signal.aborted) return
      const form = parts.closest("form")!
      const options = { signal: handle.signal }
      // On the way down, so that whoever reads the form at the same `change` finds the name in it.
      form.addEventListener("change", (event) => carrySearch(form, event), {
        capture: true,
        ...options,
      })
      form.addEventListener("change", () => readForm(form), options)
      parts.addEventListener(
        NEW_PERSON_EVENT,
        (event) => startNewPerson(form, (event as CustomEvent<string>).detail),
        options
      )
      // The Enter that took the offer of a new person may still be held when the focus is in a field.
      form.addEventListener(
        "keydown",
        (event) => {
          const isHeld = event.key === "Enter" && event.repeat
          if (isHeld && event.target instanceof HTMLInputElement) {
            event.preventDefault()
          }
        },
        options
      )
      // The form cannot be sent without a person, and the field that would say so is not in sight.
      parts.addEventListener(
        "invalid",
        ({ target }) => {
          if (target instanceof Element && target.closest("[hidden]")) {
            form.querySelector<HTMLElement>('[name="role"]:checked')?.focus()
          }
        },
        { capture: true, ...options }
      )
      // What the server drew leaves nobody out, and the picker takes it over after this island.
      parts.addEventListener(PICKER_READY_EVENT, () => readForm(form), options)
    })

    return () => {
      const { defaultAnswers, errors, person, persons } = handle.props
      const role = toRole(roleValue)
      const omittedIds = isRead
        ? findOmitted(role, handle.props.omittedIds)
        : new Set<string>()
      const offered = persons.filter(({ id }) => !omittedIds.has(id))
      const isNobodyLeft = role !== undefined && offered.length === 0
      const personName = writePersonName(person.firstName, person.lastName)

      return (
        <div mix={ref((node) => (parts = node as HTMLElement))}>
          {/* It stays, because it remembers whom to give back at another role. */}
          <div hidden={isNobodyLeft}>
            <PersonPicker
              isFirstQuestion={handle.props.isFirstQuestion}
              isLabelHidden
              isNewOffered
              isRequired
              isSingle
              defaultIds={
                defaultAnswers.relative === "" ? [] : [defaultAnswers.relative]
              }
              errors={errors}
              isUnused={isNew}
              label="Druhá osoba"
              name="relative"
              omission={
                role && {
                  persons: persons.filter(({ id }) => omittedIds.has(id)),
                  sentence: OMISSIONS[role],
                }
              }
              persons={offered}
              requiredError={RELATIVE_REQUIRED}
              searchError={SEARCH_UNFINISHED}
              subject={{
                persons: [person],
                sentence: `Osoba ${personName} v nabídce není, protože k ní přidáváš vztah.`,
              }}
            />
          </div>
          <div role="status">
            {isNobodyLeft && (
              <PersonAbsence>
                <strong>
                  Pro volbu „{ROLE_LABELS[role]}“ není koho vybrat
                </strong>
                {OMISSIONS[role]} {writeNobodyLeftAdvice(ROLE_LABELS[role])}
              </PersonAbsence>
            )}
          </div>
        </div>
      )
    }
  }
)

const findInput = (form: HTMLFormElement, name: string) =>
  form.querySelector<HTMLInputElement>(`[name="${name}"]`)!

/** Only the names: what else is known of the new person stays as it was. */
function fillName(form: HTMLFormElement, name: string) {
  const { firstName, lastName } = splitName(name)
  findInput(form, "firstName").value = firstName
  findInput(form, "lastName").value = lastName
}