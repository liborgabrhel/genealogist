import { css, type Handle, type RemixNode } from "remix/component"

import { IconPlus } from "../../ui/public/icon-plus/component.tsx"

type Props = {
  /** What it adds, _Přidat vztah_. */
  children: RemixNode
  href: string
  /** Set where it gets the focus instead of a link that has gone. */
  id?: string
}

const linkStyle = css({
  position: "relative",
  display: "inline-flex",
  alignItems: "center",
  gap: "5px",
  color: "var(--accent-hover)",
  font: "var(--type-label)",
  textDecoration: "none",
  textUnderlineOffset: "3px",
  whiteSpace: "nowrap",
  "&:hover": { color: "var(--accent-pressed)", textDecoration: "underline" },
  // As high as a finger needs.
  "&::before": {
    content: '""',
    position: "absolute",
    inset: "-12px calc(-1 * var(--space-2))",
  },
})

/** Opens the form of a new record, from the heading of the card with all of them (13e, 13f, 11k). */
export function NewRecordLink(handle: Handle<Props>) {
  return () => (
    <a
      data-rmx-reset-scroll="manual"
      href={handle.props.href}
      id={handle.props.id}
      mix={linkStyle}
    >
      <IconPlus />
      <span>{handle.props.children}</span>
    </a>
  )
}