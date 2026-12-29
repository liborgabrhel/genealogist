/** The way to the form of an event, which gets the focus when the event is brought back. */
export const toEventLinkId = (eventId: string) => `event-link-${eventId}`

/** Opens the form of a new event beside the others, and gets the focus back from it (15w). */
export const ADD_EVENT_LINK_ID = "add-event"

/** Clears the filter that has left no event on the page, and gets the focus from the last one. */
export const CLEAR_FILTER_LINK_ID = "clear-event-filter"

/** What stands on a card for an unknown date: the way to fill it in, or the one back to looking for it. */
export const toDateActionId = (eventId: string): string =>
  `event-date-${eventId}`