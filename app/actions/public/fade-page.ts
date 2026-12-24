import { type FrameCommit, type ResolveFrameOptions } from "remix/component"

import { handOnPress } from "./hand-on-press.ts"

/**
 * Fades the old page into the one `run()` draws over it. A page the browser loads by itself, without
 * the script, fades by `@view-transition` in `document.tsx`. `motion.css` has the look of both
 * (log 0007).
 */
export function fadePage(
  options: ResolveFrameOptions | undefined
): FrameCommit {
  return async (commitFrame, { signal }) => {
    if (!isPageChange(options) || !canFade()) return commitFrame()

    const transition = document.startViewTransition(commitFrame)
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

/** Somebody went to a page; a reload in development and a frame inside the page are none. */
function isPageChange(options: ResolveFrameOptions | undefined): boolean {
  const { navigationType, target } = options ?? {}
  return (
    target === undefined &&
    navigationType !== undefined &&
    navigationType !== "reload"
  )
}

function canFade(): boolean {
  return (
    "startViewTransition" in document &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  )
}