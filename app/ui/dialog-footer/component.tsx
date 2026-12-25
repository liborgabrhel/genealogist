import { css, type Handle, type RemixNode } from "remix/component"

import { ButtonLink } from "../button-link/component.tsx"
import { Dialog } from "../dialog/component.tsx"

const footerStyle = css({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "end",
  gap: "var(--space-3)",
  padding: "var(--space-4) var(--space-6)",
  borderTop: "1px solid var(--border-default)",
  backgroundColor: "var(--bg-canvas)",
  "@media (width < 48rem)": { padding: "var(--space-3) var(--space-4)" },
})

/** What ends a `Dialog`: the way out, then the main button. */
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