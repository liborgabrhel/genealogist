import { css, type Handle, type RemixNode } from "remix/component"

const columnsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  alignItems: "start",
  gap: "var(--space-4)",
  width: "100%",
  "@media (width >= 48rem)": {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    '&[data-count="3"]': { gridTemplateColumns: "repeat(3, minmax(0, 1fr))" },
    "[data-form-beside] &": { gridTemplateColumns: "minmax(0, 1fr)" },
  },
})

type Props = {
  children: RemixNode
  /** How many stand beside each other. */
  count?: 2 | 3
}

/** Fields in columns, under each other on a narrow screen. */
export function FieldColumns(handle: Handle<Props>) {
  return () => (
    <div data-count={handle.props.count} mix={columnsStyle}>
      {handle.props.children}
    </div>
  )
}