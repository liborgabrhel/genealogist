import { css, type Handle, type RemixNode } from "remix/component"

import { DialogGuard } from "../public/dialog-guard/component.tsx"

/** What the first paint of a page with a dialog waits for. A page has one. */
export const DIALOG_ID = "page-dialog"

type Props = {
  /** `DialogHeader`, then a `DialogForm`. */
  children: RemixNode
  /** The page the dialog lies over, where every way out of it leads. */
  closeHref: string
  /** The form came back unsaved, so leaving it always loses something. */
  isUnsaved?: boolean
  /** What would not be saved, a whole sentence for the question before leaving. */
  lossNotice: string
  /** Keeps what was typed at one record from the form of another. */
  recordId?: string
}

export type DialogContext = { closeHref: string; titleId: string }

/*
 * The element is the whole window and its background the shade over the page, so the dialog looks the
 * same before `showModal()`, after it and without a script.
 */
const shadeStyle = css({
  position: "fixed",
  inset: 0,
  zIndex: 4,
  display: "grid",
  gridTemplateColumns: "minmax(0, 720px)",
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
  overflowY: "auto",
  // The page under it stands still.
  overscrollBehavior: "contain",
  "&::backdrop": { backgroundColor: "transparent" },
  "@media (width < 48rem)": {
    gridTemplateColumns: "minmax(0, 1fr)",
    alignItems: "stretch",
    padding: 0,
  },
  // There is no room for a form between a header and a footer that stand (12f).
  "@media (height < 480px)": { gridTemplateRows: "minmax(min-content, 1fr)" },
})

const surfaceStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gridTemplateRows: "auto minmax(0, 1fr)",
  maxHeight: "100%",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-dialog)",
  backgroundColor: "var(--bg-surface-raised)",
  boxShadow: "var(--elev-4)",
  overflow: "hidden",
  "@media (width < 48rem)": { border: 0, borderRadius: 0, boxShadow: "none" },
  "@media (height < 480px)": { maxHeight: "none" },
})

/**
 * A dialog that is a page of its own over another one (02f): the server draws it open, for
 * `Document` to put over the page. `DialogGuard` adds what HTML cannot do.
 */
export function Dialog(handle: Handle<Props, DialogContext>) {
  const titleId = `dialog-title-${handle.id}`

  return () => {
    const { children, closeHref, isUnsaved = false } = handle.props
    const { lossNotice, recordId } = handle.props
    handle.context.set({ closeHref, titleId })
    return (
      <dialog
        id={DIALOG_ID}
        open
        aria-labelledby={titleId}
        data-rmx-key={recordId}
        mix={shadeStyle}
      >
        <div mix={surfaceStyle}>{children}</div>
        <DialogGuard isUnsaved={isUnsaved} lossNotice={lossNotice} />
      </dialog>
    )
  }
}