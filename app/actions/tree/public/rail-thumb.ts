/** What a scrollbar has to know of an area higher than what is seen of it. */
export type ScrolledArea = {
  /** How much of it is seen. */
  height: number
  scrollHeight: number
  scrollTop: number
}

/** Short enough to have somewhere to go, and long enough to be caught (02k). */
const SHORTEST = 44

/** Where the thumb of a scrollbar as high as the area is, or `null` where there is nowhere to scroll. */
export function measureThumb({
  height,
  scrollHeight,
  scrollTop,
}: ScrolledArea): { height: number; top: number } | null {
  const hidden = scrollHeight - height
  // The browser rounds the two each in its own way.
  if (hidden <= 1) return null
  const thumb = Math.max(SHORTEST, (height * height) / scrollHeight)
  return { height: thumb, top: ((height - thumb) * scrollTop) / hidden }
}

/** How far the area scrolls when the thumb goes so many pixels. */
export function toScroll(by: number, area: ScrolledArea): number {
  const thumb = measureThumb(area)
  if (thumb === null) return 0
  return (by * (area.scrollHeight - area.height)) / (area.height - thumb.height)
}