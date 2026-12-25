import { css, type Handle, type RemixNode } from "remix/component"

const bodyStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  alignContent: "start",
  gap: "var(--space-6)",
  padding: "var(--space-6)",
  overflowY: "auto",
  overscrollBehavior: "contain",
  "& > * + *": {
    paddingTop: "var(--space-6)",
    borderTop: "1px solid var(--border-default)",
  },
  "@media (width < 48rem)": { paddingInline: "var(--space-4)" },
  "@media (height < 480px)": { overflowY: "visible" },
})

/** What scrolls between the header and the footer of a `Dialog`, with a line between its parts. */
export function DialogBody(handle: Handle<{ children: RemixNode }>) {
  return () => <div mix={bodyStyle}>{handle.props.children}</div>
}