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
import { describeDate } from "../../utils/describe-date.ts"
import { writeAgeInLife } from "../../utils/partial-date.ts"
import { writeCount } from "../../utils/public/count-text.ts"
import { type DateSpan } from "../../utils/public/date-text.ts"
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

const timelineStyle = css({
  containerType: "inline-size",
  margin: 0,
  padding: 0,
  listStyle: "none",
})

/*
 * The shape of the point says whose the event is and only the colour whether its date is certain; both
 * are said in a word too (13e). The date is over the name, and beside it from 480 px up. The way to the
 * form stands in a column of its own, and in the narrow shape it takes no room from the name (15j).
 */
const eventStyle = css({
  "--point-fill": "var(--text-faint)",
  "--point-line": "var(--text-faint)",
  position: "relative",
  display: "grid",
  gridTemplateColumns: "11px minmax(0, 1fr) auto",
  gap: "0 14px",
  paddingBottom: "20px",
  "&:last-child": { paddingBottom: 0 },
  "&[data-is-doubtful]": {
    "--point-fill": "var(--warning)",
    "--point-line": "var(--warning)",
  },
  '&:not([data-role="own"])': { "--point-fill": "transparent" },
  "&::before": {
    content: '""',
    gridArea: "1 / 1",
    boxSizing: "border-box",
    width: "11px",
    height: "11px",
    marginTop: "6px",
    border: "2px solid var(--point-line)",
    borderRadius: "var(--radius-round)",
    backgroundColor: "var(--point-fill)",
  },
  '&[data-role="unstated"]::before': { borderStyle: "dashed" },
  "&::after": {
    content: '""',
    gridColumn: 1,
    gridRow: "1 / span 2",
    justifySelf: "center",
    margin: "21px 0 -22px",
    borderLeft: "1.5px solid var(--border-strong)",
  },
  "&:last-child::after": { display: "none" },
  // Nobody knows that it came last.
  "&:has(+ [data-is-undated])::after": { borderLeftStyle: "dashed" },
  "@container (width >= 480px)": {
    gridTemplateColumns: "104px 11px minmax(0, 1fr) auto",
    gap: "0 var(--space-4)",
    "&::before, &::after": { gridArea: "1 / 2" },
  },
})

const dateStyle = css({
  gridColumn: 2,
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: "0 var(--space-2)",
  "& > b": { fontWeight: 600 },
  "& > small": { color: "var(--text-muted)", font: "var(--type-detail)" },
  "[data-is-doubtful] > & > :is(b, [data-is-doubt])": {
    color: "var(--warning-strong)",
  },
  "@container (width >= 480px)": {
    gridArea: "1 / 1",
    flexDirection: "column",
    flexWrap: "nowrap",
    alignItems: "flex-end",
    paddingTop: "1px",
    textAlign: "right",
  },
})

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

const textsStyle = css({
  gridColumn: "2 / -1",
  minWidth: 0,
  overflowWrap: "anywhere",
  "& a": { textUnderlineOffset: "3px" },
  "& p": {
    maxWidth: "68ch",
    margin: "2px 0 0",
    color: "var(--text-secondary)",
    whiteSpace: "pre-line",
  },
  "& > [data-is-detail]": {
    color: "var(--text-muted)",
    font: "var(--type-hint)",
  },
  "& [data-is-label]": { color: "var(--text-muted)" },
  "@container (width >= 480px)": { gridArea: "1 / 3" },
})

const titleStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "2px 10px",
  "& > h3": { minWidth: 0, font: "var(--type-entry)" },
  "& > span": {
    flex: "none",
    padding: "0 var(--space-2)",
    border: "1px solid var(--border-strong)",
    borderRadius: "var(--radius-round)",
    color: "var(--text-secondary)",
    font: "var(--type-button-small)",
    whiteSpace: "nowrap",
  },
  "& > [data-is-missing]": {
    borderColor: "var(--text-faint)",
    borderStyle: "dashed",
  },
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
        {/* Safari takes a list without marks for no list. */}
        <ol mix={timelineStyle} role="list">
          {events.map((event) =>
            renderEvent(
              event,
              life,
              view,
              renderEditLink(event, personId, view)
            )
          )}
        </ol>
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
  const { doubt, spoken, text } = describeDate(date)
  const isUndated = !hasYear(date)
  const age = writeEventAge(event, life)
  return (
    <li
      data-is-doubtful={doubt !== undefined || isUndated ? "" : undefined}
      data-is-undated={isUndated ? "" : undefined}
      data-role={role ?? "unstated"}
      data-rmx-key={id}
      key={id}
      mix={eventStyle}
    >
      <div mix={dateStyle}>
        <b>
          {spoken === undefined ? (
            text
          ) : (
            <>
              <span aria-hidden="true">{text}</span>
              <span mix={hiddenTextStyle}>{spoken}</span>
            </>
          )}
        </b>
        {doubt !== undefined && (
          <small aria-hidden="true" data-is-doubt="">
            {doubt}
          </small>
        )}
        {age !== undefined && <small>{age}</small>}
      </div>
      <div mix={textsStyle}>
        <div mix={titleStyle}>
          <h3>{renderTitle(event, view)}</h3>
          {role === "related" && <span>související</span>}
          {role === null && <span data-is-missing="">zařazení neuvedeno</span>}
        </div>
        <p data-is-detail="">{renderDetails(event, view)}</p>
        {description !== null && <p>{description}</p>}
        {note !== null && (
          <p>
            <span data-is-label="">Poznámka:</span> {note}
          </p>
        )}
      </div>
      {editLink}
    </li>
  )
}

const hasYear = ({ end, start }: DateSpan) =>
  (start.year ?? end?.year) !== undefined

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