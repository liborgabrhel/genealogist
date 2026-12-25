import { clientEntry, css, type Handle, on } from "remix/component"

import { Button } from "../../../ui/public/button/component.tsx"
import { Checkbox } from "../../../ui/public/checkbox/component.tsx"
import { DateField } from "../../../ui/public/date-field/component.tsx"
import { FieldColumns } from "../../../ui/public/field-columns/component.tsx"
import { FieldInput } from "../../../ui/public/field-input/component.tsx"
import { FieldLabel } from "../../../ui/public/field-label/component.tsx"
import { FieldTextArea } from "../../../ui/public/field-text-area/component.tsx"
import { Field } from "../../../ui/public/field/component.tsx"
import { type EventRow, findEventErrors, markSubmitted } from "./event-rows.ts"
import { eventFieldName, type EventValues } from "./event-values.ts"

type Props = {
  /** By the field's name, as the server answered the last submission. */
  errors: Record<string, string[]>
  /** The events the form was sent with. */
  events: EventValues[]
  /** What the type is offered from; another text makes a new type. */
  eventTypes: string[]
}

type TextField = Exclude<keyof EventValues, "isRelated">

const EMPTY_EVENT: EventValues = {
  name: "",
  type: "",
  date: "",
  place: "",
  note: "",
  isRelated: false,
}

const rowsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-4)",
  "&:empty": { display: "none" },
})

const rowStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-4)",
  minWidth: 0,
  margin: 0,
  padding: "var(--space-4)",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-card)",
  backgroundColor: "var(--bg-surface)",
})

const legendStyle = css({
  // Inside the frame rather than across its line.
  float: "left",
  padding: 0,
  color: "var(--text-secondary)",
  font: "var(--type-label)",
})

/** The rows of events to create with the person, added and deleted without a request. */
export const NewEvents = clientEntry(
  import.meta.url,
  function NewEvents(handle: Handle<Props>) {
    const eventTypesId = `event-types-${handle.id}`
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
          <datalist id={eventTypesId}>
            {handle.props.eventTypes.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          <div mix={rowsStyle}>
            {rows.map((row, index) => {
              const control = (name: TextField) => ({
                name: eventFieldName(index, name),
                defaultValue: row.values[name],
              })
              const findErrors = (name: keyof EventValues) =>
                findEventErrors(errors, row, name)

              return (
                <fieldset key={row.key} mix={rowStyle}>
                  <legend mix={legendStyle}>{index + 1}. nová událost</legend>
                  <FieldColumns>
                    <Field errors={findErrors("type")} isRequired>
                      <FieldLabel>Typ události</FieldLabel>
                      <FieldInput {...control("type")} list={eventTypesId} />
                    </Field>
                    <Field
                      errors={findErrors("name")}
                      hint="Když název nevyplníš, archiv místo něj zobrazí typ události."
                    >
                      <FieldLabel>Název</FieldLabel>
                      <FieldInput {...control("name")} />
                    </Field>
                    <DateField errors={findErrors("date")} {...control("date")}>
                      <FieldLabel>Datum</FieldLabel>
                    </DateField>
                    <Field errors={findErrors("place")}>
                      <FieldLabel>Místo</FieldLabel>
                      <FieldInput {...control("place")} />
                    </Field>
                  </FieldColumns>
                  <Field errors={findErrors("note")}>
                    <FieldLabel>Poznámka</FieldLabel>
                    <FieldTextArea {...control("note")} />
                  </Field>
                  <Field hint="Když políčko necháš prázdné, událost bude vlastní této osobě.">
                    <Checkbox
                      name={eventFieldName(index, "isRelated")}
                      defaultChecked={row.values.isRelated}
                    >
                      Událost s osobou jen souvisí
                    </Checkbox>
                  </Field>
                  <Button
                    mix={[
                      css({ justifySelf: "end" }),
                      on("click", () => {
                        rows = rows.filter((other) => other !== row)
                        void handle.update()
                      }),
                    ]}
                    size="small"
                    variant="danger"
                  >
                    Smazat
                  </Button>
                </fieldset>
              )
            })}
          </div>

          <Button
            mix={[
              css({ justifySelf: "start" }),
              on("click", () => {
                rows = [...rows, toRow(EMPTY_EVENT)]
                void handle.update()
              }),
            ]}
          >
            Přidat událost
          </Button>
        </>
      )
    }
  }
)