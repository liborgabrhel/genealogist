import { type Database, inList } from "remix/data-table"

import { type EventRecord, findEvent } from "../../data/event-record.server.ts"
import { findEventSummary } from "../../data/event-summary.server.ts"
import { type PersonListView } from "../../data/person-list.server.ts"
import { persons } from "../../data/tables.ts"
import {
  chooseWording,
  type Message,
  type MessageNote,
} from "../../utils/message.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { type EventOriginAddress, getPersonsView } from "./event-origin.tsx"
import { describeEventPage } from "./event-page-note.ts"
import { tellEvent } from "./event-title.ts"
import { describeLostDeaths } from "./lost-death-notes.ts"
import { hrefToPerson } from "./persons-view.ts"
import { offerMarriage } from "./saved-event-message.ts"

/** With more of them the message would leave the last ones out. */
const LINE_COUNT = 3

type Correction = {
  /** The event as it was before. */
  recorded: EventRecord
  /** Those who have lost their death by it. */
  withoutDeathIds: string[]
}

/**
 * Says that a correction of an event is saved and what follows from it (15n, 15z): that the event has left
 * the timeline or the page of events the form was opened from, who is left without a death, and the marriage
 * of a wedding. The offer is made only when the correction has to do with it, and gives way to the others.
 */
export async function describeCorrectedEvent(
  transaction: Database,
  { recorded, withoutDeathIds }: Correction,
  origin: EventOriginAddress
): Promise<Message> {
  const summary = (await findEventSummary(transaction, recorded.id))!
  const corrected = (await findEvent(transaction, recorded.id))!
  const linkedIds = getLinkedIds(corrected)
  const names = await findNames(transaction, [
    ...(origin.kind === "person" ? [origin.personId] : []),
    ...linkedIds,
    ...withoutDeathIds,
  ])
  const notes: MessageNote[] = []
  if (origin.kind === "events") {
    const event = { id: recorded.id, summary }
    notes.push(
      ...(await describeEventPage(transaction, event, origin.view, "Teď je"))
    )
  } else if (
    getLinkedIds(recorded).includes(origin.personId) &&
    !linkedIds.includes(origin.personId)
  ) {
    const { personId, view } = origin
    notes.push(describeLeaving(names, personId, linkedIds[0]!, view))
  }
  notes.push(
    ...describeLostDeaths(
      withoutDeathIds.map((id) => ({ id, name: names.get(id)! })),
      LINE_COUNT - notes.length,
      getPersonsView(origin)
    )
  )
  if (
    recorded.type.name !== corrected.type.name ||
    recorded.ownerIds.join() !== corrected.ownerIds.join()
  ) {
    const address =
      origin.kind === "events" ? { ...origin, eventId: recorded.id } : origin
    notes.push(...(await offerMarriage(transaction, summary, address)))
  }
  return {
    ...(notes.length > 0 && { notes: notes.slice(0, LINE_COUNT) }),
    text: tellEvent("Uloženo —", summary),
    tone: "info",
  }
}

/** Everybody the event is linked to, those whose it is first. */
const getLinkedIds = ({ ownerIds, relatedIds, unplacedIds }: EventRecord) => [
  ...ownerIds,
  ...relatedIds,
  ...unplacedIds,
]

/** The page the form lies over has the event no more, so it leads to somebody who does. */
function describeLeaving(
  names: Map<string, string>,
  personId: string,
  leftId: string,
  view: PersonListView
): MessageNote {
  const write = (whom: string) =>
    `Událost v archivu zůstala. Na téhle ose není, protože k ní ${whom} už není připojená.`
  const label = `Stránka osoby ${names.get(leftId)!}`
  return {
    text: chooseWording([
      write(`osoba ${names.get(personId)!}`),
      write("tahle osoba"),
    ]),
    link: { label, path: hrefToPerson(leftId, view), spokenLabel: label },
  }
}

async function findNames(
  transaction: Database,
  ids: string[]
): Promise<Map<string, string>> {
  const rows = await transaction
    .query(persons)
    .where(inList("id", [...new Set(ids)]))
    .all()
  return new Map(
    rows.map(({ first_name, id, last_name }) => [
      id,
      writePersonName(first_name, last_name),
    ])
  )
}