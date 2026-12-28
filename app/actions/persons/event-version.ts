import { type EventRecord } from "../../data/event-record.server.ts"

/** The name under which the question sends what the event was when it asked. */
export const ASKED_VERSION = "version"

/**
 * What tells an event from what it may become meanwhile. Who it is linked to is a part of it, because
 * the form of a new person and the deletion of one change that and leave the event as it is.
 */
export const writeEventVersion = ({
  ownerIds,
  relatedIds,
  unplacedIds,
  updatedAt,
}: EventRecord) =>
  [updatedAt, ...[ownerIds, relatedIds, unplacedIds].map((ids) => ids.join())]
    // An id has neither of the two.
    .join(" ")