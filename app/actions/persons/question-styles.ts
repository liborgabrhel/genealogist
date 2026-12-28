import { css } from "remix/component"

/** What a question before a deletion says of the rest of the archive, a heading over each part (12d). */
export const tallyStyle = css({
  "& > section + section": {
    marginTop: "10px",
    paddingTop: "10px",
    borderTop: "1px solid var(--border-default)",
  },
  "& h3": {
    marginBottom: "2px",
    color: "var(--text-muted)",
    font: "var(--type-label)",
  },
  "& p, & ul": {
    margin: 0,
    padding: 0,
    color: "var(--text-secondary)",
    listStyle: "none",
    overflowWrap: "anywhere",
  },
  "& > section > p": { marginBottom: "2px" },
  "& li + li": { marginTop: "2px" },
  "& b": { color: "var(--text-primary)", fontWeight: 600 },
  // The whole of it stands on the page under the question.
  "& [data-is-text]": {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 3,
    overflow: "hidden",
    whiteSpace: "pre-line",
  },
})

/** That the deletion can be taken back. */
export const noteStyle = css({
  margin: 0,
  color: "var(--text-muted)",
  font: "var(--type-hint)",
})