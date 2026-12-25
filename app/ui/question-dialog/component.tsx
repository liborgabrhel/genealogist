import { css, type Handle, type RemixNode } from "remix/component"

import { DIALOG_ID } from "../dialog/component.tsx"
import { DialogGuard } from "../public/dialog-guard/component.tsx"

type Props = {
  /** Where the answer is sent. */
  action: string
  /** `QuestionDialogTitle`, what it asks about, then `QuestionDialogActions`. */
  children: RemixNode
  /** Where every way out leads, to the page the question was asked from. */
  closeHref: string
  /** The record it asks about. */
  recordId: string
}

export type QuestionDialogContext = { closeHref: string; titleId: string }

/* The whole window, as in `Dialog`, so that it looks the same before `showModal()` and after it. */
const shadeStyle = css({
  position: "fixed",
  inset: 0,
  zIndex: 4,
  display: "grid",
  gridTemplateColumns: "minmax(0, 460px)",
  gridTemplateRows: "minmax(0, 1fr)",
  alignItems: "center",
  justifyContent: "center",
  width: "100%",
  maxWidth: "none",
  height: "100dvh",
  maxHeight: "none",
  margin: 0,
  padding: "var(--space-6)",
  border: 0,
  backgroundColor: "var(--overlay)",
  color: "var(--text-primary)",
  "&::backdrop": { backgroundColor: "transparent" },
  "@media (width < 48rem)": { padding: "var(--space-4)" },
})

/* It scrolls as a whole, so the buttons are reached past everything the question says (12d). */
const surfaceStyle = css({
  maxHeight: "100%",
  padding: "22px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-dialog)",
  backgroundColor: "var(--bg-surface-raised)",
  boxShadow: "var(--elev-4)",
  overflowY: "auto",
  overscrollBehavior: "contain",
  // Not a gap, because an empty place for an error would have one too.
  "& > * + *:not(:empty)": { marginTop: "var(--space-3)" },
})

/**
 * A question about a record that is a page of its own (02f, 12d), small on a phone too, since nothing
 * is written in it. The surface is the form that answers it.
 */
export function QuestionDialog(handle: Handle<Props, QuestionDialogContext>) {
  const titleId = `question-title-${handle.id}`

  return () => {
    const { action, children, closeHref, recordId } = handle.props
    handle.context.set({ closeHref, titleId })
    return (
      <dialog
        id={DIALOG_ID}
        open
        aria-labelledby={titleId}
        // The form of the same record is another dialog.
        data-rmx-key={`question-${recordId}`}
        mix={shadeStyle}
      >
        <form
          action={action}
          data-rmx-reset-focus="manual"
          data-rmx-reset-scroll="manual"
          method="post"
          mix={surfaceStyle}
        >
          {children}
        </form>
        <DialogGuard isUnsaved={false} />
      </dialog>
    )
  }
}