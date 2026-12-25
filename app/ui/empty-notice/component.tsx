import { css, type Handle, type RemixNode } from "remix/component"

const noticeStyle = css({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "10px",
  justifySelf: "center",
  width: "100%",
  maxWidth: "440px",
  padding: "30px var(--space-6)",
  border: "1px dashed var(--border-strong)",
  borderRadius: "var(--radius-card)",
  backgroundColor: "var(--bg-surface)",
  overflowWrap: "anywhere",
  textAlign: "center",
  "& > svg": { color: "var(--text-muted)" },
  "& > :is(h2, h3)": { font: "var(--type-notice)" },
  "& > p": {
    maxWidth: "40ch",
    margin: 0,
    color: "var(--text-secondary)",
  },
  "& > a": { marginTop: "var(--space-1)" },
})

/**
 * In place of a list with nothing in it: an icon, an `h2`, a sentence and the one way on (12m). In a
 * `Dialog`, whose title is an `h2`, it is an `h3`.
 */
export function EmptyNotice(handle: Handle<{ children: RemixNode }>) {
  return () => <div mix={noticeStyle}>{handle.props.children}</div>
}