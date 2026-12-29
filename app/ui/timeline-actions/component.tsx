import { css, type Handle, type RemixNode } from "remix/component"

type Props = {
  /** Small buttons, the `quiet` one after the one that is expected. */
  children: RemixNode
  /** `warning` on an entry that waits for something. */
  tone?: "warning"
}

const actionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  gap: "var(--space-2)",
  marginTop: "var(--space-2)",
})

/** What can be done with the event of a `TimelineEntry`, at the end of its `TimelineTexts` (15r). */
export function TimelineActions(handle: Handle<Props>) {
  return () => {
    const { children, tone } = handle.props
    return (
      <div data-timeline-actions="" data-tone={tone} mix={actionsStyle}>
        {children}
      </div>
    )
  }
}