import { css, type Handle, type RemixNode } from "remix/component"

import { IconArrowDown } from "../icon-arrow-down/component.tsx"
import { IconArrowUp } from "../icon-arrow-up/component.tsx"
import { IconChevronsUpDown } from "../icon-chevrons-up-down/component.tsx"
import { hiddenTextStyle } from "../public/hidden-text-style.ts"

export type SortDirection = "ascending" | "descending"

type Props = {
  /** The name of the column. */
  children: RemixNode
  /** How the list is sorted by it now, or nothing when it is not. */
  direction?: SortDirection
  href: string
  /** What the press does, _seřadit od Z do A_. */
  outcome: string
}

const linkStyle = css({
  display: "inline-flex",
  alignItems: "center",
  gap: "5px",
  minHeight: "44px",
  marginInline: "-6px",
  paddingInline: "6px",
  color: "var(--text-secondary)",
  textDecoration: "none",
  textUnderlineOffset: "3px",
  "& svg": { flex: "none", color: "var(--text-muted)" },
  "&:hover": { color: "var(--text-primary)", textDecoration: "underline" },
  // As high as the head of the list, which would cut off a ring around it.
  "&:focus-visible": { outlineOffset: "-3px" },
  "&[data-direction]": {
    color: "var(--text-primary)",
    "& svg": { color: "var(--accent-text)" },
  },
  "@container (width >= 960px)": { minHeight: "40px" },
})

/** The heading of a column that sorts its list. The heading itself carries the `aria-sort` (02g). */
export function SortLink(handle: Handle<Props>) {
  return () => {
    const { children, direction, href, outcome } = handle.props
    return (
      <a
        data-direction={direction}
        data-rmx-reset-focus="manual"
        href={href}
        mix={linkStyle}
      >
        {children}
        {direction === undefined ? (
          <IconChevronsUpDown size={13} />
        ) : direction === "ascending" ? (
          <IconArrowUp size={13} />
        ) : (
          <IconArrowDown size={13} />
        )}
        <span mix={hiddenTextStyle}>, {outcome}</span>
      </a>
    )
  }
}