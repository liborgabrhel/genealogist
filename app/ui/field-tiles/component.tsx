import { css, type Handle, type RemixNode } from "remix/component"

import { Field } from "../public/field/component.tsx"

type Props = {
  /** `FieldTile`s. */
  children: RemixNode
  /** Always two beside each other, for pairs. Otherwise as many as fit, three at most. */
  columns?: 2
  defaultValue: string
  name: string
}

export type FieldTilesContext = {
  defaultValue: string
  isRequired: boolean
  name: string
}

const tilesStyle = css({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(max(132px, 30%), 1fr))",
  gap: "var(--space-2)",
  '&[data-columns="2"]': { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" },
})

/**
 * The control of a `Field` for one of several options that need a word of explanation (02b). Its circles
 * are in sight, so it can be seen that nothing is chosen yet.
 */
export function FieldTiles(handle: Handle<Props, FieldTilesContext>) {
  return () => {
    const { children, columns, defaultValue, name } = handle.props
    const { controlId, describedBy, isInvalid, isRequired, labelId } =
      handle.context.get(Field)
    handle.context.set({ defaultValue, isRequired, name })
    return (
      <div
        id={controlId}
        aria-describedby={describedBy}
        aria-invalid={isInvalid ? "true" : undefined}
        aria-labelledby={labelId}
        data-columns={columns}
        mix={tilesStyle}
        role="radiogroup"
      >
        {children}
      </div>
    )
  }
}