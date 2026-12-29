import { css, type Handle, type RemixNode } from "remix/component"

const actionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--space-3)",
  marginLeft: "auto",
  // The search has the free room before it, and so have the views of the page.
  "@media (width >= 48rem)": {
    ":is([data-page-search], [data-page-views]) + &": { marginLeft: 0 },
  },
})

/** What can be done on the page, at the far end of its header. */
export function PageActions(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <div data-page-actions="" mix={actionsStyle}>
      {handle.props.children}
    </div>
  )
}