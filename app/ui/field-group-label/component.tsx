import { css, type Handle, type RemixNode } from "remix/component"

import { Field } from "../public/field/component.tsx"

const labelStyle = css({
  color: "var(--text-secondary)",
  font: "var(--type-label)",
})

/** The name of a `Field` whose control is a group, such as a `FieldChoice`. */
export function FieldGroupLabel(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <span id={handle.context.get(Field).labelId} mix={labelStyle}>
      {handle.props.children}
    </span>
  )
}