import { clientEntry, type Handle } from "remix/component"

import { DateField } from "../../../ui/public/date-field/component.tsx"
import { FieldLabel } from "../../../ui/public/field-label/component.tsx"

type Props = {
  defaultValue: string
  errors?: string[]
  isFocused: boolean
}

/** When an event happened, or from when to when. */
export const EventDate = clientEntry(
  import.meta.url,
  function EventDate(handle: Handle<Props>) {
    return () => (
      <DateField {...handle.props} name="date">
        <FieldLabel>Datum</FieldLabel>
      </DateField>
    )
  }
)