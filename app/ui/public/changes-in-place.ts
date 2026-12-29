/**
 * Whether a form that is sent changes the page in place. Elsewhere it would load a whole page and take the
 * focus from the control, so there a form waits until it is sent by hand.
 */
export const canChangeInPlace = () =>
  typeof NavigateEvent !== "undefined" &&
  "sourceElement" in NavigateEvent.prototype