import { css, type Handle, type RemixNode } from "remix/component"

const foldedStyle = css({
  color: "var(--text-secondary)",
  font: "var(--type-hint)",
  overflowWrap: "anywhere",
  "& > summary": {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    borderRadius: "var(--space-1)",
    color: "var(--accent-hover)",
    font: "var(--type-label)",
    cursor: "pointer",
    listStyle: "none",
    textUnderlineOffset: "3px",
    "&::-webkit-details-marker": { display: "none" },
    "&:hover": { textDecoration: "underline" },
    // As high as a finger needs.
    "&::before": {
      content: '""',
      position: "absolute",
      inset: "-12px calc(-1 * var(--space-2))",
    },
    "& > svg": { rotate: "-90deg" },
  },
  "&[open] > summary > svg": { rotate: "0deg" },
})

/**
 * What only some need to read, under a `<summary>` of one line with an `IconChevronDown` of 14 px, and
 * then the text (02b). It unfolds without a script.
 */
export function FoldedText(handle: Handle<{ children: RemixNode }>) {
  return () => <details mix={foldedStyle}>{handle.props.children}</details>
}