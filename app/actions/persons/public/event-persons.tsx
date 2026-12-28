import { clientEntry, type Handle, ref } from "remix/component"

import { FieldColumns } from "../../../ui/public/field-columns/component.tsx"
import {
  PersonPicker,
  PICKER_READY_EVENT,
} from "../../../ui/public/person-picker/component.tsx"
import { type PersonChoice } from "../../../utils/public/person-choice.ts"

/** The names of the two fields. */
const FIELDS = ["owners", "related"] as const

type EventField = (typeof FIELDS)[number]

type Props = {
  /** Who is chosen when the page comes. */
  defaultIds: Record<EventField, string[]>
  errors: Partial<Record<EventField, string[]>>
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

/**
 * Whose the event is and who is only related to it (15e). Whoever is chosen in one field leaves the
 * other. Without a script both may hold them, and the save refuses.
 */
export const EventPersons = clientEntry(
  import.meta.url,
  function EventPersons(handle: Handle<Props>) {
    let parts: HTMLElement
    let chosen = handle.props.defaultIds
    let readyCount = 0
    /**
     * What the save asked of the owners and somebody only related has answered. The server's next errors
     * are another array.
     */
    let answeredErrors: string[] | undefined

    function readFields() {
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
      const { defaultIds, errors, persons } = handle.props
      if (chosen.owners.length === 0 && chosen.related.length > 0) {
        answeredErrors = errors.owners
      }
      return (
        <div mix={ref((node) => (parts = node as HTMLElement))}>
          <FieldColumns>
            {FIELDS.map((name) => {
              const other = name === "owners" ? "related" : "owners"
              return (
                <PersonPicker
                  key={name}
                  defaultIds={defaultIds[name]}
                  elsewhere={{ ids: chosen[other], label: LABELS[other] }}
                  errors={
                    errors[name] === answeredErrors ? undefined : errors[name]
                  }
                  hint={HINTS[name]}
                  label={LABELS[name]}
                  name={name}
                  persons={persons}
                />
              )
            })}
          </FieldColumns>
        </div>
      )
    }
  }
)