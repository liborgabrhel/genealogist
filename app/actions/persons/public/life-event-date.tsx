import { clientEntry, type Handle } from "remix/component"

import { DateField } from "../../../ui/public/date-field/component.tsx"
import { FieldLabel } from "../../../ui/public/field-label/component.tsx"

type Props = {
  defaultValue: string
  describedBy?: string
  errors?: string[]
  label: string
  name: string
  recordedText: string
}

/** The one date of a birth or a death. */
export const LifeEventDate = clientEntry(
  import.meta.url,
  function LifeEventDate(handle: Handle<Props>) {
    return () => {
      const { label, ...field } = handle.props
      return (
        <DateField {...field} isSingle>
          <FieldLabel>{label}</FieldLabel>
        </DateField>
      )
    }
  }
)