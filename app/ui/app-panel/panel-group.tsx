import { css, type Handle, type RemixNode } from "remix/component"

type Props = {
  /** The `PanelItem`s. */
  children: RemixNode
  label: string
}

const labelStyle = css({
  display: "block",
  padding: "0 var(--space-2) var(--space-2)",
  color: "var(--text-muted)",
  font: "var(--type-group)",
  letterSpacing: "0.1em",
  textTransform: "uppercase",
})

const listStyle = css({
  display: "grid",
  gap: "2px",
  margin: 0,
  padding: 0,
  listStyle: "none",
})

/** Sections that belong together, under their name. */
export function PanelGroup(handle: Handle<Props>) {
  const labelId = `panel-group-${handle.id}`

  return () => (
    <div>
      <span id={labelId} mix={labelStyle}>
        {handle.props.label}
      </span>
      {/* Safari takes a list without markers for no list unless it says so. */}
      <ul role="list" aria-labelledby={labelId} mix={listStyle}>
        {handle.props.children}
      </ul>
    </div>
  )
}