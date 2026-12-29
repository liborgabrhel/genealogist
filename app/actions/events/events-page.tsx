import { css, type Handle, type RemixNode } from "remix/component"

import { routes } from "../../routes.ts"
import { ButtonLink } from "../../ui/button-link/component.tsx"
import { EmptyNotice } from "../../ui/empty-notice/component.tsx"
import { IconCalendar } from "../../ui/icon-calendar/component.tsx"
import { PageActions } from "../../ui/page-actions/component.tsx"
import { PageBody } from "../../ui/page-body/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { PageWithForm } from "../../ui/page-with-form/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { IconPlus } from "../../ui/public/icon-plus/component.tsx"
import { Document } from "../document.tsx"
import { AddEventLink } from "./add-event-link.tsx"
import { EntryForm } from "./entry-form.tsx"
import { type EventEntry } from "./event-entry.ts"
import { EventsCounts } from "./events-counts.tsx"
import { EventsFilter } from "./events-filter.tsx"
import { EVENTS_ID } from "./events-pagination.tsx"
import { EventsTable } from "./events-table.tsx"
import { EventsTimeline } from "./events-timeline.tsx"
import { type ShownEvents, type UnreadYears } from "./events-view.ts"
import { LayoutSwitch } from "./layout-switch.tsx"
import { NothingFound } from "./nothing-found.tsx"

type Props = {
  /** A `Dialog` over the page. */
  dialog?: RemixNode
  /** The form of a new event, when it is open beside them. */
  entry?: EventEntry
  events: ShownEvents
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
    const { dialog, entry, events, focusedId } = handle.props
    const { isFocusAtDate, title, unreadYears } = handle.props
    const { eventCount, foundCount, personCount, view } = events
    return (
      <Document
        dialog={dialog}
        hasForm={entry !== undefined}
        path={routes.events.index.href()}
        title={title ?? (entry === undefined ? "Události" : "Přidat událost")}
      >
        <Page>
          <PageHeader>
            <PageTitle>Události</PageTitle>
            {eventCount > 0 && (
              <>
                <LayoutSwitch view={view} />
                <PageActions>
                  <AddEventLink isOpen={entry !== undefined} view={view} />
                </PageActions>
              </>
            )}
          </PageHeader>
          <PageWithForm>
            {entry !== undefined && (
              <EntryForm
                entry={entry}
                isFocused={dialog === undefined && focusedId === undefined}
                view={view}
              />
            )}
            <PageBody>
              {eventCount === 0 ? (
                <EmptyNotice>
                  <IconCalendar size={24} />
                  <h2>Zatím tu nejsou žádné události</h2>
                  {personCount === 0 ? (
                    <>
                      <p>
                        Nejdřív přidej osobu. Bez ní novou událost neuložíš.
                      </p>
                      <ButtonLink
                        href={routes.persons.add.href()}
                        variant="primary"
                      >
                        <IconPlus />
                        Přidat osobu
                      </ButtonLink>
                    </>
                  ) : (
                    <>
                      <p>Stačí typ a jedna osoba.</p>
                      {entry === undefined && (
                        <AddEventLink isOpen={false} view={view} />
                      )}
                    </>
                  )}
                </EmptyNotice>
              ) : (
                <div id={EVENTS_ID} mix={contentStyle}>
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
          </PageWithForm>
        </Page>
      </Document>
    )
  }
}