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
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { IconPlus } from "../../ui/public/icon-plus/component.tsx"
import { writeCount, writeNumber } from "../../utils/public/count-text.ts"
import { describeYearRange } from "../../utils/year-range.ts"
import { Document } from "../document.tsx"
import { EventsTimeline } from "./events-timeline.tsx"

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
}

const contentStyle = css({
  // For the `Pagination`, which shows as many pages as fit.
  containerType: "inline-size",
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-3)",
  width: "100%",
})

const countsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "space-between",
  gap: "2px var(--space-4)",
  margin: 0,
  color: "var(--text-muted)",
  font: "var(--type-hint)",
})

/** Everything that happened in the archive, in the order it happened (15p). */
export function EventsPage(handle: Handle<Props>) {
  return () => {
    const { dialog, events, focusedId, title = "Události" } = handle.props
    const { isFocusAtDate } = handle.props
    const { eventCount, pageCount, personCount, view } = events
    return (
      <Document dialog={dialog} path={routes.events.index.href()} title={title}>
        <Page>
          <PageHeader>
            <PageTitle>Události</PageTitle>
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
                <p mix={countsStyle}>
                  <span>{renderCounts(events)}</span>
                  {pageCount > 1 && (
                    <span>
                      Strana {writeNumber(view.page)} z {writeNumber(pageCount)}
                    </span>
                  )}
                </p>
                <EventsTimeline
                  events={events}
                  focusedId={focusedId}
                  isFocusAtDate={isFocusAtDate}
                />
              </div>
            )}
          </PageBody>
        </Page>
      </Document>
    )
  }
}

/** How many there are and between which years. */
function renderCounts({ eventCount, years }: EventList) {
  const count = writeCount(eventCount, ["událost", "události", "událostí"])
  if (years === null) return count
  const { spoken, text } = describeYearRange(years)
  return (
    <>
      {count} ·{" "}
      {spoken === undefined ? (
        text
      ) : (
        <>
          <span aria-hidden="true">{text}</span>
          <span mix={hiddenTextStyle}>{spoken}</span>
        </>
      )}
    </>
  )
}