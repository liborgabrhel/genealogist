/** The way to the form of an event, which gets the focus when the event is brought back. */
export const toEventLinkId = (eventId: string) => `event-link-${eventId}`

/** What stands on a card for an unknown date: the way to fill it in, or the one back to looking for it. */
export const toDateActionId = (eventId: string): string =>
  `event-date-${eventId}`