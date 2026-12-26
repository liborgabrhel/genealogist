import { css, type Handle, type RemixNode } from "remix/component"

const groupsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-3)",
  // The link over each row would show through a dialog and a message.
  isolation: "isolate",
  "& :is(h3, h4)": { color: "var(--text-muted)", font: "var(--type-label)" },
  "& ul": {
    margin: "0 calc(-1 * var(--space-2))",
    padding: 0,
    listStyle: "none",
  },
  "& p": {
    margin: 0,
    color: "var(--text-secondary)",
    font: "var(--type-hint)",
  },
})

/** The relatives of a person, a `RelativeGroup` for each kind of them (13f, 11n). */
export function RelativeGroups(handle: Handle<{ children: RemixNode }>) {
  return () => <div mix={groupsStyle}>{handle.props.children}</div>
}