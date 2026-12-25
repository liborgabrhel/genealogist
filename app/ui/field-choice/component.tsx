import { css, type Handle, type RemixNode } from "remix/component"

import { Field } from "../public/field/component.tsx"

type Props = {
  /** Two to four `FieldChoiceOption`s. */
  children: RemixNode
  defaultValue: string
  name: string
}

export type FieldChoiceContext = { defaultValue: string; name: string }

const choiceStyle = css({
  display: "flex",
  // With a larger type the options take two rows.
  flexWrap: "wrap",
  gap: "2px",
  minHeight: "42px",
  padding: "2px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-field)",
  backgroundColor: "var(--bg-surface-raised)",
  '&[aria-invalid="true"]': {
    borderColor: "var(--danger)",
    backgroundColor: "var(--danger-tint)",
  },
})

/** The control of a `Field` for exactly one of a few short options, all of them in sight (02b). */
export function FieldChoice(handle: Handle<Props, FieldChoiceContext>) {
  return () => {
    const { children, defaultValue, name } = handle.props
    const { controlId, describedBy, isInvalid, labelId } =
      handle.context.get(Field)
    handle.context.set({ defaultValue, name })
    return (
      <div
        id={controlId}
        aria-describedby={describedBy}
        aria-invalid={isInvalid ? "true" : undefined}
        aria-labelledby={labelId}
        mix={choiceStyle}
        role="radiogroup"
      >
        {children}
      </div>
    )
  }
}