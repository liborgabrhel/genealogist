import { css, type Handle, type RemixNode } from "remix/component"

import { ButtonLink } from "../button-link/component.tsx"
import { FormSurface } from "../form-surface/component.tsx"

type Props = {
  /** The main button. */
  children: RemixNode
  /** _Zavřít_ once the form has saved something, because leaving takes nothing back. */
  closeLabel?: "Zrušit" | "Zavřít"
}

const footerStyle = css({
  position: "sticky",
  bottom: 0,
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "end",
  gap: "var(--space-3)",
  padding: "var(--space-4) var(--space-6)",
  borderTop: "1px solid var(--border-default)",
  backgroundColor: "var(--bg-canvas)",
  "@media (width < 48rem)": { padding: "var(--space-3) var(--space-4)" },
  "[data-form-beside] &": {
    zIndex: 1,
    paddingBlock: "var(--space-3)",
    "@container (width >= 880px)": { paddingInline: "20px" },
  },
  // Takes back the `scroll-padding-bottom` of the `Dialog`: a button here is always in view, and with
  // the focus it would scroll the form to its end.
  "& > *": { scrollMarginBottom: "-90px" },
  // There is no room for a form over a footer that stands (12f).
  "@media (height < 480px)": {
    position: "static",
    "& > *": { scrollMarginBottom: 0 },
  },
})

/**
 * What ends a `Dialog`: the way out, then the main button. It stands at the foot of the window while
 * the form goes on under it.
 */
export function DialogFooter(handle: Handle<Props>) {
  return () => (
    <footer mix={footerStyle}>
      <ButtonLink
        data-rmx-reset-scroll="manual"
        href={handle.context.get(FormSurface).closeHref}
      >
        {handle.props.closeLabel ?? "Zrušit"}
      </ButtonLink>
      {handle.props.children}
    </footer>
  )
}