import { css, type Handle } from "remix/component"

import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"

type Props = {
  /** What the archive does not have, _místo neuvedeno_. */
  children: string
  /** The dialog where it is filled in. */
  href: string
  /** A date nobody knows is amber, as everywhere (15b). */
  isDate?: boolean
  /** What the link does, _doplnit místo narození_. */
  outcome: string
  /** What a screen reader hears instead of the text. */
  spoken?: string
}

/* Muted, for a gap in the archive is no mistake; the line under it says that something can be done. */
const linkStyle = css({
  color: "var(--text-muted)",
  textUnderlineOffset: "3px",
  "&[data-is-date]": { color: "var(--warning-strong)" },
  "&:hover": { color: "var(--accent-hover)" },
  "@media (width < 48rem)": { paddingBlock: "13px" },
})

/** A fact the archive does not have, said in a word that leads where it is filled in (02h). */
export function MissingFact(handle: Handle<Props>) {
  return () => {
    const { children, href, isDate, outcome, spoken } = handle.props
    return (
      <a
        data-is-date={isDate ? "" : undefined}
        data-opener={outcome}
        data-rmx-reset-scroll="manual"
        href={href}
        mix={linkStyle}
      >
        {spoken === undefined ? (
          children
        ) : (
          <span aria-hidden="true">{children}</span>
        )}
        <span mix={hiddenTextStyle}>
          {spoken}, {outcome}
        </span>
      </a>
    )
  }
}