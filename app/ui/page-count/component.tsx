import { css, type Handle, type RemixNode } from "remix/component"

import { hiddenTextStyle } from "../public/hidden-text-style.ts"

type Props = {
  children: RemixNode
  /** What is counted, in words, for a screen reader and the title. */
  description: string
}

const countStyle = css({
  flex: "none",
  // On the line of the larger title.
  margin: "3px 0 0",
  marginLeft: "auto",
  color: "var(--text-secondary)",
  font: "var(--type-hint)",
  "& > span": { fontVariantNumeric: "tabular-nums" },
})

/** How much of the archive the page shows, at the far end of its header (11x). */
export function PageCount(handle: Handle<Props>) {
  return () => {
    const { children, description } = handle.props
    return (
      <p data-page-count="" mix={countStyle} title={description}>
        <span aria-hidden="true">{children}</span>
        <span mix={hiddenTextStyle}>{description}</span>
      </p>
    )
  }
}