import { clientEntry, type Handle, on } from "remix/component"

import { ErrorMessages } from "../../../ui/public/error-messages/component.tsx"
import { Input } from "../../../ui/public/input/component.tsx"

type Props = {
  /** By the field's name, as the server answered the last submission. */
  errors: Record<string, string[]>
  newTypeName: string
  selectedTypeId: string
  types: { id: string; name: string }[]
}

/** The photo's type: one of the existing ones, or the name of a new one. */
export const PhotoType = clientEntry(
  import.meta.url,
  function PhotoType(handle: Handle<Props>) {
    let isCreating =
      handle.props.types.length === 0 ||
      handle.props.newTypeName !== "" ||
      handle.props.errors["typeToCreate.name"] !== undefined

    const toggle = () =>
      on<HTMLButtonElement, "click">("click", () => {
        isCreating = !isCreating
        void handle.update()
      })

    return () => {
      const { errors, newTypeName, selectedTypeId, types } = handle.props

      return isCreating ? (
        <section key="new">
          {types.length > 0 && (
            <button type="button" mix={toggle()}>
              Vybrat existující typ
            </button>
          )}
          <Input
            label="Název typu"
            type="text"
            required
            name="typeToCreate.name"
            defaultValue={newTypeName}
            errors={errors["typeToCreate.name"]}
          />
        </section>
      ) : (
        <section key="existing">
          <button type="button" mix={toggle()}>
            Přidat nový typ
          </button>
          <select
            aria-label="Typ fotky"
            id="add-photo-typeToConnect"
            name="typeToConnect"
            defaultValue={selectedTypeId || undefined}
          >
            {types.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </select>
          <ErrorMessages errors={errors["typeToConnect"]} />
        </section>
      )
    }
  }
)