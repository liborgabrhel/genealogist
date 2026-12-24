import { clientEntry, type Handle, on } from "remix/component"

import { Fieldset } from "../../../ui/public/fieldset/component.tsx"
import { Input } from "../../../ui/public/input/component.tsx"
import { TextArea } from "../../../ui/public/text-area/component.tsx"
import { type EventRow, findEventErrors, markSubmitted } from "./event-rows.ts"
import { eventFieldName, type EventValues } from "./event-values.ts"

type Props = {
  /** By the field's name, as the server answered the last submission. */
  errors: Record<string, string[]>
  /** The events the form was sent with. */
  events: EventValues[]
}

const EMPTY_EVENT: EventValues = {
  name: "",
  type: "",
  date: "",
  place: "",
  note: "",
}

/** The rows of events to create with the person, added and deleted without a request. */
export const NewEvents = clientEntry(
  import.meta.url,
  function NewEvents(handle: Handle<Props>) {
    let nextKey = 0
    const toRow = (values: EventValues): EventRow => ({
      key: nextKey++,
      values,
    })
    let { errors } = handle.props
    let rows = markSubmitted(handle.props.events.map(toRow))

    return () => {
      // The island outlives a submission: new errors are about the rows as they stand now.
      if (handle.props.errors !== errors) {
        errors = handle.props.errors
        rows = markSubmitted(rows)
      }

      return (
        <>
          <section>
            {rows.map((row, index) => {
              const field = (name: keyof EventValues) => ({
                name: eventFieldName(index, name),
                defaultValue: row.values[name],
                errors: findEventErrors(errors, row, name),
              })

              return (
                <Fieldset key={row.key} columns={2}>
                  <Input
                    label="Název"
                    type="text"
                    required
                    {...field("name")}
                  />
                  <Input
                    label="Typ události"
                    type="text"
                    required
                    {...field("type")}
                  />
                  <Input label="Datum" type="date" {...field("date")} />
                  <Input label="Místo" type="text" {...field("place")} />
                  <TextArea label="Poznámka" {...field("note")} />
                  <button
                    type="button"
                    mix={on("click", () => {
                      rows = rows.filter((other) => other !== row)
                      void handle.update()
                    })}
                  >
                    Smazat
                  </button>
                </Fieldset>
              )
            })}
          </section>

          <button
            type="button"
            mix={on("click", () => {
              rows = [...rows, toRow(EMPTY_EVENT)]
              void handle.update()
            })}
          >
            Přidat událost
          </button>
        </>
      )
    }
  }
)