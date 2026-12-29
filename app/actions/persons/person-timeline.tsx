import { css, type Handle, type RemixNode } from "remix/component"

import { type EventRole } from "../../data/event-columns.ts"
import {
  type EventPerson,
  type PersonEvent,
} from "../../data/person-events.server.ts"
import { type PersonListView } from "../../data/person-list.server.ts"
import { type PersonLife } from "../../data/person-lives.server.ts"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { RecordCard } from "../../ui/record-card/component.tsx"
import { TimelineDate } from "../../ui/timeline-date/component.tsx"
import { TimelineEntry } from "../../ui/timeline-entry/component.tsx"
import { TimelineTexts } from "../../ui/timeline-texts/component.tsx"
import { TimelineTitle } from "../../ui/timeline-title/component.tsx"
import { Timeline } from "../../ui/timeline/component.tsx"
import { describeDate } from "../../utils/describe-date.ts"
import { hasYear, writeAgeInLife } from "../../utils/partial-date.ts"
import { writeCount } from "../../utils/public/count-text.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { isOwnBirthOrDeath, writeTimelineTitle } from "./event-title.ts"
import { NewRecordLink } from "./new-record-link.tsx"
import { hrefToEvent, hrefToPerson } from "./persons-view.ts"

type Props = {
  events: PersonEvent[]
  /** The form of a new event of the person. */
  formHref: string
  life: PersonLife
  personId: string
  personName: string
  view: PersonListView
}

/** The link to the form of a new event, which is there also when an event has left the timeline. */
export const NEW_EVENT_LINK_ID = "new-event-link"

/** The way to the form of an event, which gets the focus when the event is brought back. */
export const toEventLinkId = (eventId: string) => `event-link-${eventId}`

/** What gets the focus once an event is gone: the one after it, or the one before the last (15n). */
export function findNextEventLinkId(
  events: PersonEvent[],
  eventId: string
): string {
  const index = events.findIndex(({ id }) => id === eventId)
  const next =
    index === -1 ? undefined : (events[index + 1] ?? events[index - 1])
  return next === undefined ? NEW_EVENT_LINK_ID : toEventLinkId(next.id)
}

const editStyle = css({
  gridArea: "1 / 3",
  alignSelf: "start",
  position: "relative",
  color: "var(--accent-hover)",
  font: "var(--type-label)",
  textDecoration: "none",
  textUnderlineOffset: "3px",
  whiteSpace: "nowrap",
  "&:hover": { textDecoration: "underline" },
  // As large as a finger needs, and more of it above, away from the links in the name under it.
  "&::before": {
    content: '""',
    position: "absolute",
    inset: "-18px -12px -6px",
  },
  "@container (width >= 480px)": { gridArea: "1 / 4", marginTop: "1px" },
})

/** What happened in the life of a person and around it, in the order it happened (13e). */
export function PersonTimeline(handle: Handle<Props>) {
  return () => {
    const { events, formHref, life, personId, personName } = handle.props
    const { view } = handle.props
    const newEventLink = (
      <NewRecordLink href={formHref} id={NEW_EVENT_LINK_ID}>
        Přidat událost<span mix={hiddenTextStyle}> k osobě {personName}</span>
      </NewRecordLink>
    )
    if (events.length === 0) {
      return (
        <RecordCard action={newEventLink} title="Časová osa">
          <p>Zatím tu nejsou žádné události.</p>
        </RecordCard>
      )
    }
    return (
      <RecordCard
        action={newEventLink}
        count={writeCount(events.length, ["událost", "události", "událostí"])}
        title="Časová osa"
      >
        <Timeline>
          {events.map((event) =>
            renderEvent(
              event,
              life,
              view,
              renderEditLink(event, personId, view)
            )
          )}
        </Timeline>
      </RecordCard>
    )
  }
}

function renderEditLink(
  event: PersonEvent,
  personId: string,
  view: PersonListView
): RemixNode {
  const { spoken, text } = describeDate(event.date)
  return (
    <a
      data-rmx-reset-scroll="manual"
      href={hrefToEvent(event.id, personId, view)}
      id={toEventLinkId(event.id)}
      mix={editStyle}
    >
      Upravit
      {/* Of several events of one type only the date tells which it is. */}
      <span mix={hiddenTextStyle}>
        {` událost: ${writeTimelineTitle(event)}, ${spoken ?? text}`}
      </span>
    </a>
  )
}

function renderEvent(
  event: PersonEvent,
  life: PersonLife,
  view: PersonListView,
  editLink: RemixNode
) {
  const { date, description, id, note, role } = event
  const age = writeEventAge(event, life)
  return (
    <TimelineEntry date={date} entryId={id} key={id} role={role}>
      <TimelineDate date={date}>
        {age !== undefined && <small>{age}</small>}
      </TimelineDate>
      <TimelineTexts>
        <TimelineTitle>
          <h3>{renderTitle(event, view)}</h3>
          {role === "related" && <span>související</span>}
          {role === null && <span data-is-missing="">zařazení neuvedeno</span>}
        </TimelineTitle>
        <p data-is-detail="">{renderDetails(event, view)}</p>
        {description !== null && <p>{description}</p>}
        {note !== null && (
          <p>
            <span data-is-label="">Poznámka:</span> {note}
          </p>
        )}
      </TimelineTexts>
      {editLink}
    </TimelineEntry>
  )
}

/**
 * How old the person was. When nobody knows the year of a death, only what is their own is certain to
 * have come before it.
 */
function writeEventAge(
  { date, role, type }: PersonEvent,
  { birth, death, state }: PersonLife
): string | undefined {
  if (role === "own" && type.key === "birth") return undefined
  const isDeathDated = death !== null && hasYear(death.date)
  if (role !== "own" && state.kind !== "living" && !isDeathDated) {
    return undefined
  }
  return writeAgeInLife(
    { birth: birth?.date ?? null, death: death?.date ?? null },
    date
  )
}

/**
 * What `writeTimelineTitle()` says, with links to the others: its own name, or the type and those whose it
 * is without the person of the page, who would only read their own name there.
 */
function renderTitle(event: PersonEvent, view: PersonListView): RemixNode {
  const { name, owners, type } = event
  if (name !== null) return name
  if (owners.length === 0 || isOwnBirthOrDeath(event)) return type.name
  return (
    <>
      {type.name}: {renderPeople(owners, view)}
    </>
  )
}

/** The type of a named event, the place, and who else it is linked to unless the title says so. */
function renderDetails(event: PersonEvent, view: PersonListView): RemixNode {
  const { linked, name, owners, place, role, type } = event
  const isSaidInTitle = name === null && !isOwnBirthOrDeath(event)
  return (
    <>
      {name !== null && `${type.name} · `}
      {place ?? "místo neuvedeno"}
      {owners.length > 0 && !isSaidInTitle && (
        <>
          {` · ${writeBelonging(role, owners.length)} `}
          {renderPeople(owners, view)}
        </>
      )}
      {role === "related" &&
        owners.length === 0 &&
        " · neuvedeno, čí je to událost"}
      {linked.length > 0 && (
        <>
          {linked.length === 1
            ? " · další připojená osoba: "
            : " · další připojené osoby: "}
          {renderPeople(linked, view)}
        </>
      )}
    </>
  )
}

function writeBelonging(role: EventRole | null, count: number): string {
  const verb = role === "own" ? "patří i" : "patří"
  return count === 1 ? `${verb} osobě` : `${verb} těmto osobám:`
}

function renderPeople(people: EventPerson[], view: PersonListView): RemixNode {
  return people.map(({ first_name, id, last_name, role }, index) => (
    <>
      {index > 0 && ", "}
      <a href={hrefToPerson(id, view)}>
        {writePersonName(first_name, last_name, role ?? undefined)}
      </a>
    </>
  ))
}