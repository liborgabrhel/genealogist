import { clientEntry, type Handle, on } from "remix/component"

import { Fieldset } from "../../../ui/public/fieldset/component.tsx"
import { Input } from "../../../ui/public/input/component.tsx"
import { TextArea } from "../../../ui/public/text-area/component.tsx"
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
    // The key keeps what somebody typed with its row when a row above it is deleted.
    const toRow = (values: EventValues) => ({ key: nextKey++, values })
    let rows = handle.props.events.map(toRow)

    return () => (
      <>
        <section>
          {rows.map((row, index) => {
            const field = (name: keyof EventValues) => ({
              id: `add-person-event-${row.key}-${name}`,
              name: eventFieldName(index, name),
              defaultValue: row.values[name],
              errors: handle.props.errors[eventFieldName(index, name)],
            })

            return (
              <Fieldset key={row.key} columns={2}>
                <Input label="Name" type="text" required {...field("name")} />
                <Input label="Type" type="text" required {...field("type")} />
                <Input label="Date" type="date" {...field("date")} />
                <Input label="Place" type="text" {...field("place")} />
                <TextArea label="Note" {...field("note")} />
                <button
                  type="button"
                  mix={on("click", () => {
                    rows = rows.filter((other) => other !== row)
                    void handle.update()
                  })}
                >
                  Delete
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
          Add Event
        </button>
      </>
    )
  }
)