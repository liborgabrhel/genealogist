type Guarded = {
  /** Asks whether to give the changes up, and calls `leave` when they are. */
  ask: (leave: () => void) => void
  /** The link that closes the form, which knows how to leave the page as it was. */
  findCloseLink: () => HTMLAnchorElement
  /** Whether something would be lost by a page of that address, or by the end of this one. */
  isLosing: (address?: string) => boolean
}

/**
 * Stops whatever would leave a form with a change, for a question. Every way out is a navigation, so there is
 * one place that asks (log 0009).
 */
export function guardLoss(
  { ask, findCloseLink, isLosing }: Guarded,
  signal: AbortSignal
): void {
  // Before the listener of the runtime, which leaves a navigation that was refused alone.
  window.navigation?.addEventListener(
    "navigate",
    (event) => {
      if (event.defaultPrevented || !isLosing(event.destination.url)) return
      if (!event.cancelable || event.formData !== null) return
      // The browser asks about these by itself, in the words of `beforeunload`.
      if (event.navigationType === "reload") return
      if (event.hashChange || event.downloadRequest !== null) return
      event.preventDefault()
      const { key, url } = event.destination
      ask(() => {
        const closeLink = findCloseLink()
        if (event.navigationType === "traverse") {
          window.navigation.traverseTo(key)
        } else if (url === closeLink.href) {
          closeLink.click()
        } else {
          window.navigation.navigate(url)
        }
      })
    },
    { capture: true, signal }
  )
  window.addEventListener(
    "beforeunload",
    (event) => {
      if (!isLosing()) return
      event.preventDefault()
      event.returnValue = ""
    },
    { signal }
  )
}