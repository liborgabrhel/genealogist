import { css, type Handle, type RemixNode } from "remix/component"

import { IconTrash } from "../icon-trash/component.tsx"
import { QuestionDialog } from "../question-dialog/component.tsx"

const titleStyle = css({
  display: "flex",
  alignItems: "center",
  gap: "var(--space-3)",
  "& > span": {
    display: "inline-flex",
    flex: "none",
    alignItems: "center",
    justifyContent: "center",
    width: "34px",
    height: "34px",
    borderRadius: "var(--radius-round)",
    backgroundColor: "var(--danger-subtle)",
    color: "var(--danger)",
  },
  "& > h2": { minWidth: 0, font: "var(--type-question)" },
  // The focus is there to be read out, nothing can be done with it.
  "& > h2:focus": { outline: "none" },
})

/**
 * What a `QuestionDialog` asks. It takes the focus, so that a screen reader goes on through what the
 * question says and Enter deletes nothing.
 */
export function QuestionDialogTitle(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <div mix={titleStyle}>
      <span>
        <IconTrash />
      </span>
      <h2
        id={handle.context.get(QuestionDialog).titleId}
        autofocus
        tabIndex={-1}
      >
        {handle.props.children}
      </h2>
    </div>
  )
}