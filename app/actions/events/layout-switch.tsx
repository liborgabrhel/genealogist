import { css, type Handle } from "remix/component"

import { type EventListView } from "../../data/event-list.server.ts"
import { hrefToChangedEvents } from "./events-view.ts"

const switchStyle = css({
  display: "inline-flex",
  flex: "none",
  marginLeft: "auto",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-field)",
  backgroundColor: "var(--bg-surface-raised)",
  "& > a": {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "38px",
    padding: "0 14px",
    // Inside the line around the switch.
    borderRadius: "calc(var(--radius-field) - 1px)",
    color: "var(--text-secondary)",
    font: "var(--type-button)",
    textDecoration: "none",
    whiteSpace: "nowrap",
    "&:hover": {
      backgroundColor: "var(--bg-canvas)",
      color: "var(--text-primary)",
    },
    '&[aria-current="page"]': {
      backgroundColor: "var(--accent-subtle)",
      boxShadow: "inset 0 0 0 1px var(--accent-solid)",
      color: "var(--accent-text)",
    },
    "&:focus-visible": { zIndex: 1 },
  },
  // A row of its own under the title (15y).
  "@media (width < 48rem)": {
    flex: "1 1 100%",
    order: 1,
    marginLeft: 0,
    "& > a": { flex: "1 1 0", minHeight: "42px" },
  },
})

/**
 * The timeline or the list of the same events (15p). The timeline has one order, so the page stays only
 * when the list is in that one too.
 */
export function LayoutSwitch(handle: Handle<{ view: EventListView }>) {
  return () => {
    const { view } = handle.props
    const isInOrder = view.sort === "date" && !view.isDescending
    const options = [
      {
        change: {
          isDescending: false,
          layout: "timeline",
          page: isInOrder ? view.page : 1,
          sort: "date",
        },
        label: "Časová osa",
      },
      { change: { layout: "list", page: view.page }, label: "Seznam" },
    ] as const
    return (
      <nav aria-label="Zobrazení událostí" mix={switchStyle}>
        {options.map(({ change, label }) => (
          <a
            aria-current={view.layout === change.layout ? "page" : undefined}
            data-rmx-reset-focus="manual"
            href={
              view.layout === change.layout
                ? hrefToChangedEvents(view, { page: view.page })
                : hrefToChangedEvents(view, change)
            }
            key={change.layout}
          >
            {label}
          </a>
        ))}
      </nav>
    )
  }
}