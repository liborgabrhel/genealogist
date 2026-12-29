import { css, type Handle, type RemixNode } from "remix/component"

import { DialogForm } from "../dialog-form/component.tsx"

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
  "[data-form-beside] &": {
    paddingTop: "20px",
    "@container (width >= 880px)": { paddingInline: "20px" },
  },
})

/** What stands between the header and the footer of a `Dialog`, with a line between its parts. */
export function DialogBody(handle: Handle<{ children: RemixNode }>) {
  return () => {
    const { draft, entryKey } = handle.context.get(DialogForm)
    return (
      <div
        data-is-returned={draft === "returned" ? "" : undefined}
        data-rmx-key={entryKey}
        data-rmx-preserve-dom={draft === "kept" ? "" : undefined}
        mix={bodyStyle}
      >
        {handle.props.children}
      </div>
    )
  }
}