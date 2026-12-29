import { css, type Handle, type RemixNode } from "remix/component"

import { FormSurface } from "../form-surface/component.tsx"
import { DialogGuard } from "../public/dialog-guard/component.tsx"

/** What the first paint of a page with a dialog waits for. A page has one. */
export const DIALOG_ID = "page-dialog"

type Props = {
  /** `DialogHeader`, then a `DialogForm` of a `DialogBody` and a `DialogFooter`. */
  children: RemixNode
  /** The page the dialog lies over, where every way out of it leads. */
  closeHref: string
  /** The form came back unsaved, so leaving it always loses something. */
  isUnsaved?: boolean
  /** What would not be saved, a whole sentence for the question before leaving. */
  lossNotice: string
  /**
   * What gets the focus when the link the dialog was opened by has gone with what was saved. Of several it is
   * the first one that the page has.
   */
  nextFocusId?: string | string[]
  /** Keeps what was typed at one record from the form of another. */
  recordId?: string
}

/*
 * The element is the whole window and its background the shade over the page, so the dialog looks the
 * same before `showModal()`, after it and without a script. It is what scrolls: a taller surface runs
 * out of the window, which shows that there is more of it (02f).
 */
const shadeStyle = css({
  position: "fixed",
  inset: 0,
  zIndex: 4,
  display: "grid",
  gridTemplateColumns: "minmax(0, 720px)",
  gridTemplateRows: "minmax(min-content, 1fr)",
  alignItems: "center",
  justifyContent: "center",
  width: "100%",
  maxWidth: "none",
  height: "100dvh",
  maxHeight: "none",
  margin: 0,
  padding: "0 var(--space-6)",
  // What gets the focus is not left under the footer.
  scrollPaddingBottom: "90px",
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
  "@media (height < 480px)": { scrollPaddingBottom: 0 },
})

const surfaceStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gridTemplateRows: "auto 1fr",
  // Not a padding of the shade, which would hold the footer that far over the end of the window.
  marginBlock: "var(--space-6)",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-dialog)",
  backgroundColor: "var(--bg-surface-raised)",
  boxShadow: "var(--elev-4)",
  // With `hidden` the footer would stick to the surface, which does not scroll.
  overflow: "clip",
  "@media (width < 48rem)": {
    marginBlock: 0,
    border: 0,
    borderRadius: 0,
    boxShadow: "none",
  },
})

/**
 * A dialog that is a page of its own over another one (02f): the server draws it open, for
 * `Document` to put over the page. `DialogGuard` adds what HTML cannot do.
 */
export function Dialog(handle: Handle<Props>) {
  const titleId = `dialog-title-${handle.id}`

  return () => {
    const { children, closeHref, isUnsaved = false } = handle.props
    const { lossNotice, nextFocusId, recordId } = handle.props
    return (
      <dialog
        id={DIALOG_ID}
        open
        aria-labelledby={titleId}
        data-rmx-key={recordId}
        mix={shadeStyle}
      >
        <div mix={surfaceStyle}>
          <FormSurface closeHref={closeHref} titleId={titleId}>
            {children}
          </FormSurface>
        </div>
        <DialogGuard
          isUnsaved={isUnsaved}
          lossNotice={lossNotice}
          nextFocusId={nextFocusId}
        />
      </dialog>
    )
  }
}