import { css, type Handle, type RemixNode } from "remix/component"

type Props = {
  /** Links. */
  children: RemixNode
}

const rowStyle = css({
  display: "flex",
  flexWrap: "wrap",
  gap: "var(--space-2) var(--space-6)",
  font: "var(--type-label)",
  // Between two lines of links there has to be room for a finger.
  "@media (width < 48rem)": { rowGap: "22px" },
  "& > a": {
    position: "relative",
    minWidth: 0,
    color: "var(--accent-hover)",
    overflowWrap: "anywhere",
    textDecoration: "none",
    textUnderlineOffset: "3px",
    "&:hover": { textDecoration: "underline" },
    "&::before": {
      content: '""',
      position: "absolute",
      inset: "-4px calc(-1 * var(--space-2))",
      "@media (width < 48rem)": {
        inset: "-11px calc(-1 * var(--space-2))",
      },
    },
  },
})

/** Links to where something can be corrected, side by side as long as they fit (14s, 14aa). */
export function LinkRow(handle: Handle<Props>) {
  return () => <div mix={rowStyle}>{handle.props.children}</div>
}