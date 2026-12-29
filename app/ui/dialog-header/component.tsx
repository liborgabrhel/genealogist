import { css, type Handle, type RemixNode } from "remix/component"

import { FormSurface } from "../form-surface/component.tsx"
import { IconX } from "../public/icon-x/component.tsx"

const headerStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) auto",
  alignItems: "start",
  gap: "var(--space-4)",
  padding: "var(--space-4) var(--space-6)",
  borderBottom: "1px solid var(--border-default)",
  "& p": {
    margin: 0,
    color: "var(--text-muted)",
    font: "var(--type-hint)",
    overflowWrap: "anywhere",
  },
  "& code": { font: "var(--type-signature)" },
  "@media (width < 48rem)": { padding: "var(--space-3) var(--space-4)" },
  "[data-form-beside] &": {
    "@media (width >= 48rem)": { paddingBottom: "var(--space-3)" },
    "@container (width >= 880px)": {
      position: "sticky",
      top: 0,
      zIndex: 1,
      paddingInline: "20px",
      backgroundColor: "var(--bg-surface-raised)",
      "@media (height < 480px)": { position: "static" },
    },
  },
})

const closeStyle = css({
  display: "grid",
  placeItems: "center",
  width: "32px",
  height: "32px",
  borderRadius: "var(--radius-button)",
  color: "var(--text-muted)",
  "&:hover": {
    backgroundColor: "var(--bg-subtle)",
    color: "var(--text-primary)",
  },
  "@media (width < 48rem)": {
    width: "44px",
    height: "44px",
    // The cross stands where the smaller one would, only what can be pressed is larger.
    margin: "-6px -10px -6px 0",
  },
})

/** What stands over a dialog: its `DialogTitle`, a line of whom or what it is about, and the way out. */
export function DialogHeader(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <header mix={headerStyle}>
      <div>{handle.props.children}</div>
      <a
        aria-label="Zavřít formulář"
        data-dialog-close=""
        data-rmx-reset-scroll="manual"
        href={handle.context.get(FormSurface).closeHref}
        mix={closeStyle}
      >
        <IconX size={17} />
      </a>
    </header>
  )
}