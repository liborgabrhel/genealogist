import { css, type Handle, type RemixNode } from "remix/component"

import { ButtonLink } from "../button-link/component.tsx"
import { Dialog } from "../dialog/component.tsx"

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
  // There is no room for a form over a footer that stands (12f).
  "@media (height < 480px)": { position: "static" },
})

/**
 * What ends a `Dialog`: the way out, then the main button. It stands at the foot of the window while
 * the form goes on under it.
 */
export function DialogFooter(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <footer mix={footerStyle}>
      <ButtonLink
        data-rmx-reset-scroll="manual"
        href={handle.context.get(Dialog).closeHref}
      >
        Zrušit
      </ButtonLink>
      {handle.props.children}
    </footer>
  )
}