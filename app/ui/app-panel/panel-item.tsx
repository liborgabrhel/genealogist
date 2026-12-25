import { css, type Handle, type RemixNode } from "remix/component"
import { getContext } from "remix/middleware/async-context"

import { writeNumber } from "../../utils/public/count-text.ts"
import { findCurrent } from "./find-current.ts"

type Props = {
  /** The icon of the section and its name. */
  children: RemixNode
  /** How many records the section holds; one that counts nothing leaves it out. */
  count?: number
  href: string
}

const linkStyle = css({
  display: "flex",
  alignItems: "center",
  gap: "var(--space-3)",
  padding: "var(--space-2) var(--space-3)",
  borderRadius: "var(--radius-button)",
  color: "var(--text-secondary)",
  textDecoration: "none",
  "& svg": { flex: "none" },
  "&:hover": { backgroundColor: "var(--bg-subtle)" },
  "&[aria-current]": {
    backgroundColor: "var(--accent-subtle)",
    color: "var(--accent-text)",
    fontWeight: 600,
  },
})

const countStyle = css({
  marginLeft: "auto",
  font: "var(--type-detail)",
  fontWeight: 500,
  fontVariantNumeric: "tabular-nums",
})

/** One section in the panel, the current one marked for the eye and for a screen reader. */
export function PanelItem(handle: Handle<Props>) {
  return () => {
    const { children, count, href } = handle.props
    return (
      <li>
        <a
          aria-current={findCurrent(href, getContext().url.pathname)}
          href={href}
          mix={linkStyle}
        >
          {children}
          {count !== undefined && (
            <span mix={countStyle}>{writeNumber(count)}</span>
          )}
        </a>
      </li>
    )
  }
}