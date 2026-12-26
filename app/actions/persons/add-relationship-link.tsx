import { css, type Handle } from "remix/component"

import { IconPlus } from "../../ui/public/icon-plus/component.tsx"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"

type Props = {
  href: string
  /** The person as the list names them, by their role when nobody knows the first name. */
  personName: string
}

/* Over the link of the name, which the whole row is pressed for. Its own target is larger than it is. */
const linkStyle = css({
  position: "relative",
  zIndex: 1,
  display: "inline-flex",
  alignItems: "center",
  gap: "5px",
  borderRadius: "var(--radius-button)",
  color: "var(--accent-hover)",
  font: "var(--type-label)",
  textDecoration: "none",
  textUnderlineOffset: "3px",
  whiteSpace: "nowrap",
  "&::before": {
    content: '""',
    position: "absolute",
    inset: "-11px calc(-1 * var(--space-2))",
  },
  "&:hover": { color: "var(--accent-pressed)", textDecoration: "underline" },
  // In a column under its heading the plus alone is enough.
  "@container (width >= 960px)": {
    justifyContent: "center",
    width: "36px",
    height: "36px",
    marginBlock: "calc(-1 * var(--space-1))",
    "&::before": { inset: "calc(-1 * var(--space-1)) -6px" },
    "&:hover": {
      backgroundColor: "var(--accent-subtle)",
      textDecoration: "none",
    },
    "& > [data-is-label]": {
      position: "absolute",
      width: "1px",
      height: "1px",
      overflow: "hidden",
      clipPath: "inset(50%)",
    },
  },
})

/** Opens the form of a relationship to one of the persons in the list (12k, 12n). */
export function AddRelationshipLink(handle: Handle<Props>) {
  return () => {
    const { href, personName } = handle.props
    return (
      <a data-rmx-reset-scroll="manual" href={href} mix={linkStyle}>
        <IconPlus />
        <span data-is-label="">Přidat vztah</span>
        <span mix={hiddenTextStyle}> k osobě {personName}</span>
      </a>
    )
  }
}