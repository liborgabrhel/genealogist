import { css, type Handle, type RemixNode } from "remix/component"

const absenceStyle = css({
  margin: 0,
  padding: "var(--space-2) 13px",
  border: "1px dashed var(--border-strong)",
  borderRadius: "var(--radius-row)",
  backgroundColor: "var(--bg-inset)",
  color: "var(--text-secondary)",
  font: "var(--type-hint)",
  overflowWrap: "anywhere",
  "& > strong": {
    display: "block",
    color: "var(--text-primary)",
    font: "var(--type-button)",
  },
})

/** Where a chosen person would stand, why nobody does: a `<strong>` and a sentence (14g). */
export function PersonAbsence(handle: Handle<{ children: RemixNode }>) {
  return () => <p mix={absenceStyle}>{handle.props.children}</p>
}