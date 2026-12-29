import { css, type Handle, type RemixNode } from "remix/component"

type Props = {
  /** The `TimelineEntry`s, in the order they happened. */
  children: RemixNode
  /** Whether each entry stands in a card of its own, where the timeline is not in one itself (15q). */
  hasCards?: boolean
}

const timelineStyle = css({
  containerType: "inline-size",
  margin: 0,
  padding: 0,
  listStyle: "none",
  // A line of text does not run across the whole of a wide window.
  "&[data-has-cards]": { maxWidth: "960px" },
})

/** What happened, from the first to the last, along a line with a point for each entry (13e, 15p). */
export function Timeline(handle: Handle<Props>) {
  return () => {
    const { children, hasCards = false } = handle.props
    return (
      // Safari takes a list without marks for no list.
      <ol
        data-has-cards={hasCards ? "" : undefined}
        mix={timelineStyle}
        role="list"
      >
        {children}
      </ol>
    )
  }
}