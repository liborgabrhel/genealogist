import { type FrameCommit, type ResolveFrameOptions } from "remix/component"

import { routes } from "../../routes.ts"
import { handOnPress } from "./hand-on-press.ts"

/** A swipe back from the edge of the screen, which the browser has shown by itself. */
let isShownByBrowser = false
window.navigation?.addEventListener("navigate", (event) => {
  isShownByBrowser = event.hasUAVisualTransition
})

/**
 * Fades the old page into the one `run()` draws over it (10d). A page the browser loads by itself,
 * without the script, fades by `@view-transition` in `document.tsx`. `motion.css` has the look of
 * both (log 0007).
 */
export function fadePage(
  source: string,
  options: ResolveFrameOptions | undefined
): FrameCommit {
  const canFade =
    "startViewTransition" in document &&
    !isShownByBrowser &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches

  return async (commitFrame, { signal, to }) => {
    const type = findType(source, to, options)
    if (!canFade || type === undefined) return commitFrame()

    const transition = document.startViewTransition({
      types: [type],
      update: commitFrame,
    })
    // A fade that is skipped is no error; one that failed to draw says so through `finished`.
    transition.ready.catch(() => {})
    // Another page is on its way, and the browser would hold this one on the screen.
    signal.addEventListener("abort", () => transition.skipTransition(), {
      once: true,
    })
    const stopWaiting = handOnPress(transition)
    try {
      await transition.finished
    } finally {
      stopWaiting()
    }
  }
}

/**
 * What the drawing changes. Neither is a reload in development, a frame inside the page, nor a page
 * that stays where it is: a form that came back with errors, or a list in another order.
 */
function findType(
  source: string,
  destination: string,
  { from, navigationType, target }: ResolveFrameOptions = {}
): "page" | "theme" | undefined {
  if (target !== undefined || navigationType === undefined) return undefined
  if (readPath(source) === routes.chooseTheme.href()) return "theme"
  return from?.url && readPath(from.url) === readPath(destination)
    ? undefined
    : "page"
}

const readPath = (address: string) =>
  new URL(address, document.baseURI).pathname