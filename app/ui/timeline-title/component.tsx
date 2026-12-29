import { css, type Handle, type RemixNode } from "remix/component"

const titleStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "2px 10px",
  "& > :is(h2, h3)": { minWidth: 0, font: "var(--type-entry)" },
  "& > span": {
    flex: "none",
    padding: "0 var(--space-2)",
    border: "1px solid var(--border-strong)",
    borderRadius: "var(--radius-round)",
    color: "var(--text-secondary)",
    font: "var(--type-button-small)",
    whiteSpace: "nowrap",
  },
  "& > [data-is-missing]": {
    borderColor: "var(--text-faint)",
    borderStyle: "dashed",
  },
  "& > [data-is-new]": {
    borderColor: "var(--accent-solid)",
    color: "var(--accent-text)",
  },
  // For the `TimelineEditLink` in the corner of the card.
  "@container (width >= 480px)": {
    "[data-has-cards] > * > * > &": { paddingRight: "64px" },
  },
})

/**
 * The heading of a `TimelineEntry` and the tags beside it, each a `<span>`, one about what the archive
 * does not have with `data-is-missing` and that the entry is new with `data-is-new`.
 */
export function TimelineTitle(handle: Handle<{ children: RemixNode }>) {
  return () => <div mix={titleStyle}>{handle.props.children}</div>
}