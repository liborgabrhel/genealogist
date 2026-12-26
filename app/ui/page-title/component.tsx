import { css, type Handle, type RemixNode } from "remix/component"

/** What the skip link leads to. A page has one title, so the id is the same on all of them. */
export const PAGE_TITLE_ID = "page-title"

const titleStyle = css({
  minWidth: 0,
  overflowWrap: "anywhere",
  font: "var(--type-title)",
  '&[data-size="record"]': {
    font: "var(--type-record)",
    letterSpacing: "-0.02em",
  },
})

type Props = {
  children: RemixNode
  /** `record` is the name of one record, under the `PageHeader` that has its `Breadcrumbs` (13c). */
  size?: "page" | "record"
}

/** The name of the page, once on every one. */
export function PageTitle(handle: Handle<Props>) {
  return () => {
    const { children, size = "page" } = handle.props
    return (
      // Focusable by the skip link alone.
      <h1 id={PAGE_TITLE_ID} data-size={size} tabIndex={-1} mix={titleStyle}>
        {children}
      </h1>
    )
  }
}