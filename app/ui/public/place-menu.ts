/** Three rows of the menu, the fewest that show there is a choice (12u). */
const LEAST_ROOM = 180

/** What the menu keeps from the field and from the edge of the window. */
const GAPS = 16

/**
 * Brings the field where the menu has room under it, and says on which side of the field it belongs. It
 * goes above only when the page cannot be scrolled any further and there is more room there.
 *
 * What covers the foot of the window, the keyboard of a phone, no layout knows of. Its height goes to
 * the styles as `--covered`.
 */
export function placeMenu(
  picker: HTMLElement,
  field: HTMLElement
): "above" | "below" {
  const { height, offsetTop } = window.visualViewport ?? {
    height: window.innerHeight,
    offsetTop: 0,
  }
  const end = offsetTop + height
  const covered = Math.max(0, Math.round(window.innerHeight - end))
  picker.style.setProperty("--covered", `${covered}px`)
  field.scrollIntoView({ block: "nearest" })

  const { bottom, top } = field.getBoundingClientRect()
  const isShort = end - bottom - GAPS < LEAST_ROOM
  return isShort && top - offsetTop - GAPS >= LEAST_ROOM ? "above" : "below"
}