import { css, type Handle, type RemixNode } from "remix/component"

import { ButtonLink } from "../button-link/component.tsx"
import { QuestionDialog } from "../question-dialog/component.tsx"

const actionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "space-between",
  gap: "var(--space-2)",
  paddingTop: "6px",
})

/** What ends a `QuestionDialog`: the way out, then the button that does what it asks about. */
export function QuestionDialogActions(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <div mix={actionsStyle}>
      <ButtonLink
        data-dialog-close=""
        data-rmx-reset-scroll="manual"
        href={handle.context.get(QuestionDialog).closeHref}
      >
        Zrušit
      </ButtonLink>
      {handle.props.children}
    </div>
  )
}