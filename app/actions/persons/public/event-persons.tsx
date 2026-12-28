import { clientEntry, css, type Handle, ref } from "remix/component"

import { FieldColumns } from "../../../ui/public/field-columns/component.tsx"
import {
  PersonPicker,
  PICKER_READY_EVENT,
} from "../../../ui/public/person-picker/component.tsx"
import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import {
  type EventPlacements,
  readPlacementName,
  toPlacementName,
} from "./event-placement.ts"
import { UnplacedPersons } from "./unplaced-persons.tsx"

/** The names of the two fields. */
const FIELDS = ["owners", "related"] as const

type EventField = (typeof FIELDS)[number]

type Props = {
  /** Who is chosen when the page comes. */
  defaultIds: Record<EventField, string[]>
  /** What is chosen for those whom nobody has placed. A new event has none. */
  defaultPlacements?: EventPlacements
  /** By the name of the field. */
  errors: Record<string, string[]>
  persons: PersonChoice[]
}

const LABELS: Record<EventField, string> = {
  owners: "Čí je to událost",
  related: "S kým jen souvisí",
}

const HINTS: Record<EventField, string> = {
  owners: "Třeba dítě u narození nebo oba manželé u sňatku.",
  related:
    "Třeba rodiče u narození dítěte nebo svědci u sňatku. Výběrem osoby neříkáš, že u toho byla.",
}

const partsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-4)",
})

/**
 * Whose the event is and who is only related to it (15e). Whoever is chosen in one field leaves the
 * other. Without a script both may hold them, and the save refuses.
 *
 * Somebody nobody has placed is asked about under the fields (15k), and leaves that place for the field
 * they are chosen in. Without a script they would stay in both, so the fields offer them only with one.
 */
export const EventPersons = clientEntry(
  import.meta.url,
  function EventPersons(handle: Handle<Props>) {
    let parts: HTMLElement
    let chosen = handle.props.defaultIds
    let readyCount = 0
    /** What the save asked for and the form has answered. The server's next errors are other arrays. */
    const answeredErrors = new Set<string[] | undefined>()

    /** Another answer about somebody, and each but the last one leaves the event a person. */
    function answer({ target }: Event) {
      if (!(target instanceof HTMLSelectElement)) return
      if (readPlacementName(target.name) === undefined) return
      const { errors } = handle.props
      answeredErrors.add(errors[target.name])
      if (target.value !== "removed") answeredErrors.add(errors["owners"])
    }

    function readFields(event?: Event) {
      if (event !== undefined) answer(event)
      // A picker that has not taken over what the server drew must not be drawn again.
      if (readyCount < FIELDS.length) return
      const [owners, related] = FIELDS.map((name) => {
        const select = parts.querySelector<HTMLSelectElement>(
          `select[name="${name}"]`
        )!
        return [...select.selectedOptions].map(({ value }) => value)
      }) as [string[], string[]]
      chosen = { owners, related }
      void handle.update()
    }

    handle.queueTask((signal) => {
      if (signal.aborted) return
      const options = { signal: handle.signal }
      parts.addEventListener("change", readFields, options)
      parts.addEventListener(
        PICKER_READY_EVENT,
        () => {
          readyCount += 1
          readFields()
        },
        options
      )
    })

    return () => {
      const { defaultIds, defaultPlacements = {}, errors } = handle.props
      const { persons } = handle.props
      if (chosen.owners.length === 0 && chosen.related.length > 0) {
        answeredErrors.add(errors["owners"])
      }
      const readErrors = (name: string) =>
        answeredErrors.has(errors[name]) ? undefined : errors[name]
      const chosenIds = [...chosen.owners, ...chosen.related]
      const unplaced = persons.filter(
        ({ id }) => id in defaultPlacements && !chosenIds.includes(id)
      )
      const unplacedIds = unplaced.map(({ id }) => id)
      const isScripted = readyCount === FIELDS.length
      return (
        <div mix={[partsStyle, ref((node) => (parts = node as HTMLElement))]}>
          <FieldColumns>
            {FIELDS.map((name) => {
              const other = name === "owners" ? "related" : "owners"
              return (
                <PersonPicker
                  key={name}
                  defaultIds={defaultIds[name]}
                  elsewhere={[
                    {
                      ids: chosen[other],
                      note: "v druhém poli",
                      origin: `z pole „${LABELS[other]}“`,
                    },
                    {
                      ids: unplacedIds,
                      note: "bez zařazení",
                      origin: "z oddílu „Bez zařazení“",
                    },
                  ]}
                  errors={readErrors(name)}
                  hint={HINTS[name]}
                  label={LABELS[name]}
                  name={name}
                  persons={
                    isScripted
                      ? persons
                      : persons.filter(({ id }) => !unplacedIds.includes(id))
                  }
                />
              )
            })}
          </FieldColumns>
          {unplaced.length > 0 && (
            <UnplacedPersons
              defaultPlacements={defaultPlacements}
              errors={Object.fromEntries(
                unplacedIds.map((id) => [id, readErrors(toPlacementName(id))])
              )}
              persons={unplaced}
            />
          )}
        </div>
      )
    }
  }
)