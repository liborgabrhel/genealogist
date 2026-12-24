import { css, type Handle, type RemixNode } from "remix/component"

const actionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--space-3)",
  marginLeft: "auto",
})

/** What can be done on the page, at the far end of its header. */
export function PageActions(handle: Handle<{ children: RemixNode }>) {
  return () => <div mix={actionsStyle}>{handle.props.children}</div>
}