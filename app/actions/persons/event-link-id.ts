/** The way to the form of an event, which gets the focus when the event is brought back. */
export const toEventLinkId = (eventId: string) => `event-link-${eventId}`

/** Clears the filter that has left no event on the page, and gets the focus from the last one. */
export const CLEAR_FILTER_LINK_ID = "clear-event-filter"

/** What stands on a card for an unknown date: the way to fill it in, or the one back to looking for it. */
export const toDateActionId = (eventId: string): string =>
  `event-date-${eventId}`