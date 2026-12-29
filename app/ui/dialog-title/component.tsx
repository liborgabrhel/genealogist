import { css, type Handle, type RemixNode } from "remix/component"

import { FormSurface } from "../form-surface/component.tsx"

type Props = {
  children: RemixNode
  /** Takes the focus when the dialog opens, where a field would bring the keyboard over the data. */
  isFocused?: boolean
}

const titleStyle = css({
  font: "var(--type-title)",
  overflowWrap: "anywhere",
  // The focus is there to be read out, nothing can be done with it.
  "&:focus": { outline: "none" },
  "[data-form-beside] &": { font: "var(--type-question)" },
})

/** The name of a `Dialog`. */
export function DialogTitle(handle: Handle<Props>) {
  return () => {
    const { children, isFocused = false } = handle.props
    return (
      <h2
        id={handle.context.get(FormSurface).titleId}
        autofocus={isFocused}
        mix={titleStyle}
        tabIndex={isFocused ? -1 : undefined}
      >
        {children}
      </h2>
    )
  }
}