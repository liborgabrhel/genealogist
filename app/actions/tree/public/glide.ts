/** Lengths of `motion.css` (11r). What the hand does itself has none. */
export type Motion = "--motion-short" | "--motion-long"

export const wantsLessMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches

/** In milliseconds. A minified style has _.3s_ where `motion.css` says _300ms_. */
export const readDuration = (text: string): number =>
  Number.parseFloat(text) * (text.endsWith("ms") ? 1 : 1000)

/**
 * Calls back in each frame with how far the motion is, the last time with 1. CSS cannot do it, because what
 * is scrolled has no style. It ends early when the element leaves the page.
 *
 * @returns Stops it where it is, and `onEnd` is not called.
 */
export function glide(
  element: Element,
  motion: Motion,
  onStep: (progress: number) => void,
  onEnd: () => void
): () => void {
  const style = getComputedStyle(element)
  const animation = element.animate([], {
    duration: readDuration(style.getPropertyValue(motion)),
    easing: style.getPropertyValue("--ease-change"),
  })
  let isStopped = false
  const step = () => {
    if (isStopped) return
    if (animation.playState === "finished" || !element.isConnected) {
      onStep(1)
      onEnd()
      return
    }
    onStep(animation.effect?.getComputedTiming().progress ?? 0)
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
  return () => {
    isStopped = true
    animation.cancel()
  }
}