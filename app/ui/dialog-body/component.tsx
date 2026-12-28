import { css, type Handle, type RemixNode } from "remix/component"

type Props = {
  children: RemixNode
  /**
   * What the form is filled in from. Under another one its fields are new, empty but for what the page
   * gives them, when the form stays open after a save.
   */
  entryKey?: string
}

const bodyStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  alignContent: "start",
  gap: "var(--space-6)",
  padding: "var(--space-6)",
  "& > * + *": {
    paddingTop: "var(--space-6)",
    borderTop: "1px solid var(--border-default)",
  },
  "@media (width < 48rem)": { paddingInline: "var(--space-4)" },
})

/** What stands between the header and the footer of a `Dialog`, with a line between its parts. */
export function DialogBody(handle: Handle<Props>) {
  return () => (
    <div data-rmx-key={handle.props.entryKey} mix={bodyStyle}>
      {handle.props.children}
    </div>
  )
}