import { css, type Handle, type RemixNode } from "remix/component"

const actionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "end",
  gap: "var(--space-3)",
  width: "100%",
})

/** What ends a form, the main button last (12b). */
export function FormActions(handle: Handle<{ children: RemixNode }>) {
  return () => <div mix={actionsStyle}>{handle.props.children}</div>
}