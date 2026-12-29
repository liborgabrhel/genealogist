import { css, type Handle, type RemixNode } from "remix/component"

import { type EventList } from "../../data/event-list.server.ts"
import { routes } from "../../routes.ts"
import { ButtonLink } from "../../ui/button-link/component.tsx"
import { EmptyNotice } from "../../ui/empty-notice/component.tsx"
import { IconCalendar } from "../../ui/icon-calendar/component.tsx"
import { PageBody } from "../../ui/page-body/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { IconPlus } from "../../ui/public/icon-plus/component.tsx"
import { Document } from "../document.tsx"
import { EventsCounts } from "./events-counts.tsx"
import { EventsFilter } from "./events-filter.tsx"
import { EventsTable } from "./events-table.tsx"
import { EventsTimeline } from "./events-timeline.tsx"
import { type UnreadYears } from "./events-view.ts"
import { LayoutSwitch } from "./layout-switch.tsx"
import { NothingFound } from "./nothing-found.tsx"

type Props = {
  /** A `Dialog` over the page. */
  dialog?: RemixNode
  events: EventList
  /** The event the address leads to. */
  focusedId?: string
  /** It leads to what can be done about the date of that event. */
  isFocusAtDate?: boolean
  /** The name of the dialog, which is the page then. */
  title?: string
  /** A range the address has, and nobody can read. */
  unreadYears?: UnreadYears
}

const contentStyle = css({
  // For the `Pagination`, which shows as many pages as fit.
  containerType: "inline-size",
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-3)",
  width: "100%",
})

/** What happened in the archive, along a timeline (15p) or in a list (15v), narrowed down by a filter (15s). */
export function EventsPage(handle: Handle<Props>) {
  return () => {
    const { dialog, events, focusedId, title = "Události" } = handle.props
    const { isFocusAtDate, unreadYears } = handle.props
    const { eventCount, foundCount, personCount, view } = events
    return (
      <Document dialog={dialog} path={routes.events.index.href()} title={title}>
        <Page>
          <PageHeader>
            <PageTitle>Události</PageTitle>
            {eventCount > 0 && <LayoutSwitch view={view} />}
          </PageHeader>
          <PageBody>
            {eventCount === 0 ? (
              <EmptyNotice>
                <IconCalendar size={24} />
                <h2>Zatím tu nejsou žádné události</h2>
                {personCount === 0 && (
                  <>
                    <p>Nejdřív přidej osobu. Bez ní novou událost neuložíš.</p>
                    <ButtonLink
                      href={routes.persons.add.href()}
                      variant="primary"
                    >
                      <IconPlus />
                      Přidat osobu
                    </ButtonLink>
                  </>
                )}
              </EmptyNotice>
            ) : (
              <div mix={contentStyle}>
                <EventsFilter events={events} unreadYears={unreadYears} />
                <EventsCounts events={events} />
                {foundCount === 0 ? (
                  <NothingFound events={events} isFocused={isFocusAtDate} />
                ) : view.layout === "list" ? (
                  <EventsTable events={events} focusedId={focusedId} />
                ) : (
                  <EventsTimeline
                    events={events}
                    focusedId={focusedId}
                    isFocusAtDate={isFocusAtDate}
                  />
                )}
              </div>
            )}
          </PageBody>
        </Page>
      </Document>
    )
  }
}