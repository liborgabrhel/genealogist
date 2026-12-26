import { css, type Handle, type RemixNode } from "remix/component"

type Props = {
  /** What the page is of, the last part of the way. */
  children: RemixNode
  parentHref: string
  parentLabel: string
}

const wayStyle = css({
  flex: "1 1 180px",
  minWidth: 0,
  color: "var(--text-muted)",
  font: "var(--type-hint)",
  overflowWrap: "anywhere",
  "& > a": {
    position: "relative",
    font: "var(--type-label)",
    textUnderlineOffset: "3px",
    // As high as a finger needs, within the bar.
    "&::before": {
      content: '""',
      position: "absolute",
      inset: "-12px calc(-1 * var(--space-2))",
    },
  },
  "& > b": { color: "var(--text-primary)", font: "var(--type-label)" },
})

/**
 * In the `PageHeader` of one record, instead of its title: the way back to the list, and whose page it
 * is once the title has scrolled away (13c).
 */
export function Breadcrumbs(handle: Handle<Props>) {
  return () => {
    const { children, parentHref, parentLabel } = handle.props
    return (
      <nav aria-label="Drobečková" mix={wayStyle}>
        <a href={parentHref}>{parentLabel}</a> <span aria-hidden="true">/</span>{" "}
        <b aria-current="page">{children}</b>
      </nav>
    )
  }
}