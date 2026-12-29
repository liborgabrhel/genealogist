import { css, type Handle, type RemixNode } from "remix/component"

const textsStyle = css({
  gridColumn: "2 / -1",
  minWidth: 0,
  overflowWrap: "anywhere",
  "& a": { textUnderlineOffset: "3px" },
  "& p": {
    maxWidth: "68ch",
    margin: "2px 0 0",
    color: "var(--text-secondary)",
    whiteSpace: "pre-line",
  },
  "& [data-is-detail]": {
    color: "var(--text-muted)",
    font: "var(--type-hint)",
  },
  "& [data-is-label]": { color: "var(--text-muted)" },
  "& [data-is-cut]": {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 3,
    overflow: "hidden",
    whiteSpace: "normal",
  },
  // Over the tap area of a `FoldedText`, which reaches into the lines of names around it.
  "[data-has-cards] > * > & a": { position: "relative", zIndex: 1 },
  "[data-has-cards] > * > &": {
    isolation: "isolate",
    marginTop: "var(--space-1)",
    padding: "10px 14px var(--space-3)",
    border: "1px solid var(--border-default)",
    borderRadius: "var(--radius-card)",
    backgroundColor: "var(--bg-surface)",
  },
  "[data-has-cards] > [data-is-date-missing] > &": {
    borderColor: "var(--warning-line)",
    backgroundColor: "var(--warning-tint)",
  },
  "[data-has-cards] > [data-is-new] > &": {
    borderColor: "var(--accent-solid)",
    boxShadow: "0 0 0 1px var(--accent-solid)",
  },
  "@container (width >= 480px)": {
    gridArea: "1 / 3",
    "[data-has-cards] > * > &": {
      gridArea: "1 / 3 / 2 / -1",
      marginTop: 0,
      padding: "var(--space-3) var(--space-4) 14px",
    },
  },
})

/**
 * What the event of a `TimelineEntry` was: a `TimelineTitle` and paragraphs, `data-is-detail` on those
 * about the place and the people, `data-is-cut` on those that end after three lines, `data-is-label` on a
 * word that only names what follows.
 */
export function TimelineTexts(handle: Handle<{ children: RemixNode }>) {
  return () => <div mix={textsStyle}>{handle.props.children}</div>
}