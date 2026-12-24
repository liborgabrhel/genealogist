import { clientEntry, css, type Handle, on } from "remix/component"

import { Button } from "../../../ui/public/button/component.tsx"
import { FieldInput } from "../../../ui/public/field-input/component.tsx"
import { FieldLabel } from "../../../ui/public/field-label/component.tsx"
import { FieldSelect } from "../../../ui/public/field-select/component.tsx"
import { Field } from "../../../ui/public/field/component.tsx"

type Props = {
  /** By the field's name, as the server answered the last submission. */
  errors: Record<string, string[]>
  newTypeName: string
  selectedTypeId: string
  types: { id: string; name: string }[]
}

const typeStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  justifyItems: "start",
  gap: "var(--space-2)",
})

/** The photo's type: one of the existing ones, or the name of a new one. */
export const PhotoType = clientEntry(
  import.meta.url,
  function PhotoType(handle: Handle<Props>) {
    let isCreating =
      handle.props.types.length === 0 ||
      handle.props.newTypeName !== "" ||
      handle.props.errors["typeToCreate.name"] !== undefined

    return () => {
      const { errors, newTypeName, selectedTypeId, types } = handle.props

      return (
        <div mix={typeStyle}>
          {isCreating ? (
            <Field key="new" errors={errors["typeToCreate.name"]} isRequired>
              <FieldLabel>Název typu</FieldLabel>
              <FieldInput name="typeToCreate.name" defaultValue={newTypeName} />
            </Field>
          ) : (
            <Field key="existing" errors={errors["typeToConnect"]}>
              <FieldLabel>Typ fotky</FieldLabel>
              <FieldSelect
                name="typeToConnect"
                defaultValue={selectedTypeId || undefined}
              >
                {types.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </FieldSelect>
            </Field>
          )}
          {types.length > 0 && (
            <Button
              key="toggle"
              mix={on("click", () => {
                isCreating = !isCreating
                void handle.update()
              })}
              size="small"
              variant="quiet"
            >
              {isCreating ? "Vybrat existující typ" : "Přidat nový typ"}
            </Button>
          )}
        </div>
      )
    }
  }
)