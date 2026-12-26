/** Where the buttons stop (11q). The wheel and the fingers stop anywhere between them. */
const STEPS = [0.25, 0.33, 0.5, 0.67, 0.8, 1, 1.25, 1.5, 2]

/** What reads as the same number of percent is not another step. */
const TOLERANCE = 0.005

/** The step after this scale, `undefined` at the end of the range. */
export function findNextScale(
  scale: number,
  direction: "larger" | "smaller"
): number | undefined {
  return direction === "larger"
    ? STEPS.find((step) => step > scale + TOLERANCE)
    : STEPS.findLast((step) => step < scale - TOLERANCE)
}

/** Reads as 100 %. */
export const isWhole = (scale: number) => Math.round(scale * 100) === 100

/** With a space that does not break, _67 %_. */
export const writeScale = (scale: number) => `${Math.round(scale * 100)}\u00a0%`