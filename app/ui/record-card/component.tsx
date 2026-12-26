import { css, type Handle, type RemixNode } from "remix/component"

type Props = {
  /** The one thing that can be done with the part, a link. */
  action?: RemixNode
  children: RemixNode
  /** How much there is of it, _8 událostí_. */
  count?: string
  /** A link to the page the part has of its own. */
  foot?: RemixNode
  /** What an address with this fragment leads to. */
  fragment?: string
  title: string
}

const cardStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "14px",
  padding: "18px var(--space-6) 22px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-card)",
  backgroundColor: "var(--bg-surface)",
  "@media (width < 48rem)": { padding: "14px var(--space-4) 18px" },
  "& > p": {
    margin: 0,
    color: "var(--text-secondary)",
    overflowWrap: "anywhere",
  },
})

const headStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: "2px var(--space-3)",
  "& > h2": { font: "var(--type-question)" },
  "& > span": {
    color: "var(--text-muted)",
    font: "var(--type-hint)",
    fontVariantNumeric: "tabular-nums",
  },
  "& > a": { marginLeft: "auto" },
})

const footStyle = css({
  paddingTop: "var(--space-3)",
  borderTop: "1px solid var(--border-default)",
  font: "var(--type-label)",
  "& > a": {
    position: "relative",
    textDecoration: "none",
    textUnderlineOffset: "3px",
    "&:hover": { textDecoration: "underline" },
    // As high as a finger needs.
    "&::before": {
      content: '""',
      position: "absolute",
      inset: "-12px calc(-1 * var(--space-2))",
    },
  },
})

/** One part of a record's page, under its own heading (02h). */
export function RecordCard(handle: Handle<Props>) {
  const titleId = `record-card-${handle.id}`

  return () => {
    const { action, children, count, foot, fragment, title } = handle.props
    return (
      <section id={fragment} aria-labelledby={titleId} mix={cardStyle}>
        <div mix={headStyle}>
          <h2 id={titleId}>{title}</h2>
          {count !== undefined && <span>{count}</span>}
          {action}
        </div>
        {children}
        {foot && <div mix={footStyle}>{foot}</div>}
      </section>
    )
  }
}