import { type Handle, type RemixNode } from "remix/component"

import { type ListedEvent } from "../../data/event-list.server.ts"
import { TimelineDate } from "../../ui/timeline-date/component.tsx"
import { TimelineEntry } from "../../ui/timeline-entry/component.tsx"
import { TimelineTexts } from "../../ui/timeline-texts/component.tsx"
import { TimelineTitle } from "../../ui/timeline-title/component.tsx"
import { NAMES_IN_TITLE, writeOtherNames } from "../persons/event-title.ts"
import { EventPeople, renderNames } from "./event-people.tsx"

/** One event of the archive: when, what, where and whose it is (15q). */
export function EventCard(handle: Handle<{ event: ListedEvent }>) {
  return () => {
    const { event } = handle.props
    const { date, description, id, name, note } = event
    const { owners, related, unplaced } = event
    const areOwnersInTitle = name === null && owners.length <= NAMES_IN_TITLE
    return (
      <TimelineEntry
        date={date}
        entryId={id}
        role={owners.length > 0 ? "own" : related.length > 0 ? "related" : null}
      >
        <TimelineDate date={date} />
        <TimelineTexts>
          <TimelineTitle>
            <h2>{renderTitle(event)}</h2>
          </TimelineTitle>
          <p data-is-detail="">{writeDetails(event)}</p>
          {!areOwnersInTitle && (
            <EventPeople label="Čí je to událost" people={owners} />
          )}
          <EventPeople label="S kým jen souvisí" people={related} />
          <EventPeople label="Bez zařazení" people={unplaced} />
          {description !== null && <p data-is-cut="">{description}</p>}
          {note !== null && (
            <p data-is-cut="">
              <span data-is-label="">Poznámka:</span> {note}
            </p>
          )}
        </TimelineTexts>
      </TimelineEntry>
    )
  }
}

/** The name the event has in its form too, with links to the persons (15j). */
function renderTitle({ name, owners, type }: ListedEvent): RemixNode {
  if (name !== null) return name
  if (owners.length === 0) return type.name
  return (
    <>
      {type.name}: {renderNames(owners.slice(0, NAMES_IN_TITLE))}
      {writeOtherNames(owners.length)}
    </>
  )
}

/** The type unless the title begins with it, the place, and that nobody knows whose the event is. */
function writeDetails(event: ListedEvent): string {
  const { name, owners, place, related, type, unplaced } = event
  const isLinked = related.length + unplaced.length > 0
  return [
    ...(name === null ? [] : [type.name]),
    place ?? "místo neuvedeno",
    ...(owners.length > 0
      ? []
      : [isLinked ? "neuvedeno, čí je to událost" : "bez připojených osob"]),
  ].join(" · ")
}