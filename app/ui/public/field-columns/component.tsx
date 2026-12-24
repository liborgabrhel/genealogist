import { css, type Handle, type RemixNode } from "remix/component"

const columnsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  alignItems: "start",
  gap: "var(--space-4)",
  width: "100%",
  "@media (width >= 48rem)": {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
})

/** Fields in two columns, under each other on a narrow screen. */
export function FieldColumns(handle: Handle<{ children: RemixNode }>) {
  return () => <div mix={columnsStyle}>{handle.props.children}</div>
}