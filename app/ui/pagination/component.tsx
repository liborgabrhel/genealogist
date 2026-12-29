import { css, type Handle, type RemixNode } from "remix/component"

import { writeNumber } from "../../utils/public/count-text.ts"
import { IconArrowLeft } from "../icon-arrow-left/component.tsx"
import { IconArrowRight } from "../icon-arrow-right/component.tsx"
import { findPageSlots } from "./find-page-slots.ts"

type Props = {
  /** What of the list is on the page, _51–100 z 248_. */
  children: RemixNode
  hrefToPage: (page: number) => string
  /** Whether it has a frame of its own, where the list above it has none. */
  isFramed?: boolean
  /** What the pages are of, for a screen reader. */
  label: string
  page: number
  pageCount: number
}

const footStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "var(--space-2) var(--space-4)",
  padding: "var(--space-3)",
  borderTop: "1px solid var(--border-default)",
  backgroundColor: "var(--bg-canvas)",
  color: "var(--text-muted)",
  font: "var(--type-hint)",
  "&[data-is-framed]": {
    border: "1px solid var(--border-default)",
    borderRadius: "var(--radius-card)",
  },
  "@container (width >= 960px)": { paddingInline: "18px" },
})

const pagesStyle = css({
  display: "flex",
  alignItems: "center",
  gap: "var(--space-1)",
  marginLeft: "auto",
})

/* One look for a page, a gap and the place of an arrow that would lead nowhere, so all are as wide. */
const slotStyle = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minWidth: "40px",
  height: "44px",
  padding: "0 6px",
  border: "1px solid transparent",
  borderRadius: "var(--radius-button)",
  "&:any-link": {
    borderColor: "var(--border-default)",
    backgroundColor: "var(--bg-surface)",
    color: "var(--text-secondary)",
    textDecoration: "none",
  },
  "&:any-link:hover": {
    borderColor: "var(--border-strong)",
    color: "var(--text-primary)",
  },
  "&[aria-current]": {
    backgroundColor: "var(--accent-solid)",
    color: "var(--text-inverse)",
    fontWeight: 600,
  },
  "&[data-gap]": { minWidth: "16px", padding: 0 },
  "@container (width < 440px)": { "&[data-is-spare]": { display: "none" } },
  "@container (width >= 440px)": {
    minWidth: "36px",
    height: "36px",
    "&[data-gap]": { minWidth: "36px" },
    '&[data-gap="narrow"]': { display: "none" },
  },
})

/**
 * The foot of a list that has more than one page (02g). It stands in a container, whose width says
 * how many pages it shows.
 */
export function Pagination(handle: Handle<Props>) {
  return () => {
    const { children, hrefToPage, isFramed = false } = handle.props
    const { label, page, pageCount } = handle.props
    return (
      <div data-is-framed={isFramed ? "" : undefined} mix={footStyle}>
        <span>{children}</span>
        <nav aria-label={label} mix={pagesStyle}>
          {page > 1 ? (
            <a
              aria-label="Předchozí strana"
              href={hrefToPage(page - 1)}
              mix={slotStyle}
            >
              <IconArrowLeft />
            </a>
          ) : (
            <span mix={slotStyle} />
          )}
          {findPageSlots(page, pageCount).map((slot) =>
            slot.kind === "gap" ? (
              <span
                aria-hidden="true"
                data-gap={slot.isNarrow ? "narrow" : ""}
                mix={slotStyle}
              >
                …
              </span>
            ) : slot.page === page ? (
              <span aria-current="page" mix={slotStyle}>
                {writeNumber(page)}
              </span>
            ) : (
              <a
                data-is-spare={slot.isSpare ? "" : undefined}
                href={hrefToPage(slot.page)}
                mix={slotStyle}
              >
                {writeNumber(slot.page)}
              </a>
            )
          )}
          {page < pageCount ? (
            <a
              aria-label="Další strana"
              href={hrefToPage(page + 1)}
              mix={slotStyle}
            >
              <IconArrowRight />
            </a>
          ) : (
            <span mix={slotStyle} />
          )}
        </nav>
      </div>
    )
  }
}