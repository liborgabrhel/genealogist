import { css, type Handle, type Props as ElementProps } from "remix/component"

import { type FieldAttribute, fieldAttributes } from "../field-control.ts"
import { selectStyle } from "../field-control-style.ts"
import { Field } from "../field/component.tsx"
import { IconChevronDown } from "../icon-chevron-down/component.tsx"

const boxStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  alignItems: "center",
})

const arrowStyle = css({
  gridArea: "1 / 1",
  justifySelf: "end",
  marginInlineEnd: "11px",
  color: "var(--text-muted)",
  pointerEvents: "none",
})

/** The control of a `Field` for one of the options, or for several with `multiple`. */
export function FieldSelect(
  handle: Handle<Omit<ElementProps<"select">, FieldAttribute>>
) {
  return () => (
    <div mix={boxStyle}>
      <select
        {...handle.props}
        {...fieldAttributes(handle.context.get(Field))}
        mix={selectStyle}
      />
      {!handle.props.multiple && <IconChevronDown mix={arrowStyle} />}
    </div>
  )
}