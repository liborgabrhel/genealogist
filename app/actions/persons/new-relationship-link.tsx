import { css, type Handle } from "remix/component"

import { IconPlus } from "../../ui/public/icon-plus/component.tsx"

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

/** Opens the form of a new relationship, from the heading of the card with all of them (13f, 11k). */
export function NewRelationshipLink(handle: Handle<{ href: string }>) {
  return () => (
    <a data-rmx-reset-scroll="manual" href={handle.props.href} mix={linkStyle}>
      <IconPlus />
      Přidat vztah
    </a>
  )
}