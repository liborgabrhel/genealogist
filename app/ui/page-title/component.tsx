import { css, type Handle, type RemixNode } from "remix/component"

/** What the skip link leads to. A page has one title, so the id is the same on all of them. */
export const PAGE_TITLE_ID = "page-title"

const titleStyle = css({
  minWidth: 0,
  overflowWrap: "anywhere",
  font: "var(--type-title)",
})

/** The name of the page, once on every one. */
export function PageTitle(handle: Handle<{ children: RemixNode }>) {
  return () => (
    // Focusable by the skip link alone.
    <h1 id={PAGE_TITLE_ID} tabIndex={-1} mix={titleStyle}>
      {handle.props.children}
    </h1>
  )
}