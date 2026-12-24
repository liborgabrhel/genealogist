import { css } from "remix/component"

import { PAGE_TITLE_ID } from "../page-title/component.tsx"

const skipLinkStyle = css({
  position: "fixed",
  top: "var(--space-2)",
  left: "var(--space-2)",
  zIndex: 3,
  padding: "var(--space-2) var(--space-4)",
  borderRadius: "var(--radius-button)",
  backgroundColor: "var(--bg-surface-raised)",
  boxShadow: "var(--elev-3)",
  "&:not(:focus)": { transform: "translateY(-200%)" },
})

/** Takes a keyboard past the panel. Nobody sees it until it has the focus. */
export function SkipLink() {
  return () => (
    <a href={`#${PAGE_TITLE_ID}`} mix={skipLinkStyle}>
      Přeskočit na obsah
    </a>
  )
}