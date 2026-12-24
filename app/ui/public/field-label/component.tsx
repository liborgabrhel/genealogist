import { css, type Handle, type RemixNode } from "remix/component"

import { Field } from "../field/component.tsx"

const labelStyle = css({
  color: "var(--text-secondary)",
  font: "var(--type-label)",
})

/** The name of a `Field`'s control. */
export function FieldLabel(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <label htmlFor={handle.context.get(Field).controlId} mix={labelStyle}>
      {handle.props.children}
    </label>
  )
}