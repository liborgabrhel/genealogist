import { css, type Handle, type RemixNode } from "remix/component"

type Props = {
  children: RemixNode
  /** Without it the fields keep their own widths. */
  columns?: 1 | 2
}

const fieldsetStyle = css({
  display: "grid",
  position: "relative",
  gridTemplateRows: "auto",
  justifyItems: "start",
  alignItems: "start",
  gap: "var(--space-6)",
  width: "100%",
  '&[data-columns="1"]': { gridTemplateColumns: "1fr" },
  '&[data-columns="2"]': { gridTemplateColumns: "repeat(2, 1fr)" },
})

export function Fieldset(handle: Handle<Props>) {
  return () => (
    <fieldset data-columns={handle.props.columns} mix={fieldsetStyle}>
      {handle.props.children}
    </fieldset>
  )
}