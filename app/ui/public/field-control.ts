import { type FieldContext } from "./field/component.tsx"

/** What a `Field` decides about its control. */
export type FieldAttribute =
  | "aria-describedby"
  | "aria-invalid"
  | "class"
  | "id"
  | "mix"
  | "required"
  | "role"

export function fieldAttributes(field: FieldContext) {
  return {
    "aria-describedby": field.describedBy,
    "aria-invalid": field.isInvalid ? ("true" as const) : undefined,
    id: field.controlId,
    required: field.isRequired,
  }
}