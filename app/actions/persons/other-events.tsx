import { css, type Handle } from "remix/component"

import { type EventListItem } from "../../data/events.server.ts"
import { FieldColumns } from "../../ui/public/field-columns/component.tsx"
import { FieldLabel } from "../../ui/public/field-label/component.tsx"
import { FieldSelect } from "../../ui/public/field-select/component.tsx"
import { Field } from "../../ui/public/field/component.tsx"
import { IconChevronDown } from "../../ui/public/icon-chevron-down/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { writeDateSpan } from "../../utils/public/date-text.ts"
import { type PersonValues } from "./person-form.ts"
import { NewEvents } from "./public/new-events.tsx"

type Props = {
  errors: FieldErrors
  /** The events a person can be linked to. */
  events: EventListItem[]
  /** The names a type of a new event is offered from. */
  eventTypes: string[]
  values: PersonValues
}

const detailsStyle = css({
  "& > summary": {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) auto",
    alignItems: "start",
    gap: "var(--space-3)",
    minHeight: "44px",
    cursor: "pointer",
    listStyle: "none",
    "&::-webkit-details-marker": { display: "none" },
    "& h3": { font: "var(--type-name)" },
    "& p": {
      margin: 0,
      color: "var(--text-muted)",
      font: "var(--type-hint)",
    },
    "& > svg": { marginTop: "4px", color: "var(--text-muted)" },
  },
  "&[open] > summary > svg": { rotate: "180deg" },
})

const contentStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-4)",
  paddingTop: "var(--space-4)",
  "& > p": { margin: 0 },
})

function toOption({ date, id, name }: EventListItem) {
  return (
    <option key={id} value={id}>
      {name} ({writeDateSpan(date)})
    </option>
  )
}

/** The events of a new person beside the birth and the death, folded until somebody needs them (12f). */
export function OtherEvents(handle: Handle<Props>) {
  return () => {
    const { errors, events, eventTypes, values } = handle.props
    const {
      eventsToCreate,
      ownEventsToConnect: own,
      relatedEventsToConnect: related,
    } = values
    // An error is only about what was filled in. `DialogGuard` unfolds what somebody folded over it.
    const isUsed = eventsToCreate.length + own.length + related.length > 0

    return (
      <details open={isUsed} mix={detailsStyle}>
        <summary>
          <div>
            <h3>Další události</h3>
            <p>
              Třeba sňatek nebo narození syna. Vlastní narození a úmrtí vyplň
              nahoře.
            </p>
          </div>
          <IconChevronDown />
        </summary>

        <div mix={contentStyle}>
          {events.length > 0 ? (
            <FieldColumns>
              <Field errors={errors["ownEventsToConnect"]}>
                <FieldLabel>Vlastní události</FieldLabel>
                <FieldSelect
                  multiple
                  name="ownEventsToConnect"
                  defaultValue={own}
                >
                  {events.map(toOption)}
                </FieldSelect>
              </Field>
              <Field
                errors={errors["relatedEventsToConnect"]}
                hint="Sem vyber jen události, které s osobou souvisejí, ale nejsou její vlastní."
              >
                <FieldLabel>Související události</FieldLabel>
                <FieldSelect
                  multiple
                  name="relatedEventsToConnect"
                  defaultValue={related}
                >
                  {events.map(toOption)}
                </FieldSelect>
              </Field>
            </FieldColumns>
          ) : (
            <p>Zatím tu nejsou žádné události k připojení.</p>
          )}

          <NewEvents
            errors={errors}
            events={eventsToCreate}
            eventTypes={eventTypes}
          />
        </div>
      </details>
    )
  }
}