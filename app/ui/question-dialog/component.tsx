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
  /**
   * The id of what gets the focus on the page after the answer, when the link that opened the question
   * is gone from it, or several, the first one that is there. Without it that is the title of the page.
   */
  nextFocusId?: string | string[]
  /** The record it asks about. */
  recordId: string
}

export type QuestionDialogContext = { closeHref: string; titleId: string }

/*
 * The whole window, as in `Dialog`, so that it looks the same before `showModal()` and after it. It is
 * what scrolls when the question is taller: the surface then runs out of the window, which shows that
 * there is more of it (12d).
 */
const shadeStyle = css({
  position: "fixed",
  inset: 0,
  zIndex: 4,
  display: "grid",
  gridTemplateColumns: "minmax(0, 460px)",
  gridTemplateRows: "minmax(min-content, 1fr)",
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
  overflowY: "auto",
  overscrollBehavior: "contain",
  color: "var(--text-primary)",
  "&::backdrop": { backgroundColor: "transparent" },
  "@media (width < 48rem)": { padding: "var(--space-4)" },
})

const surfaceStyle = css({
  padding: "22px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-dialog)",
  backgroundColor: "var(--bg-surface-raised)",
  boxShadow: "var(--elev-4)",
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
    const { action, children, closeHref, nextFocusId, recordId } = handle.props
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
        <DialogGuard isUnsaved={false} nextFocusId={nextFocusId} />
      </dialog>
    )
  }
}