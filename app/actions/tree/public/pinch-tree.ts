import { type TreeMover } from "./tree-mover.ts"
import { type Point } from "./tree-position.ts"

type Options = {
  canvas: HTMLElement
  /** The hand changed the scale. */
  onZoom: () => void
  mover: TreeMover
  signal: AbortSignal
}

/** One turn of a wheel says 100 and more, a pinch on a touchpad a few. No event does more than this. */
const MOST = 0.25

/** Only Safari has it, for a pinch on a touchpad, where the others send a wheel with Ctrl. */
type GestureEvent = UIEvent & {
  clientX: number
  clientY: number
  scale: number
}

/**
 * Zooms the tree by a wheel with Ctrl or ⌘, a pinch on a touchpad and two fingers (11r). A wheel alone
 * goes to the page. One finger is left to the browser, which scrolls the canvas and then the page (11z).
 *
 * A page that is zoomed itself keeps all of them. Safari zooms it by two fingers that come while it still
 * scrolls, and over a tree as large as the window nobody could zoom it back.
 */
export function pinchTree({ canvas, mover, onZoom, signal }: Options) {
  const options = { passive: false, signal }

  /** The canvas itself is not zoomed, so every browser measures it alike. */
  function toPlace({
    clientX,
    clientY,
  }: {
    clientX: number
    clientY: number
  }): Point {
    const { left, top } = canvas.getBoundingClientRect()
    return { left: clientX - left, top: clientY - top }
  }

  canvas.addEventListener(
    "wheel",
    (event) => {
      if (!event.ctrlKey && !event.metaKey) return
      if (isPageZoomed()) return
      event.preventDefault()
      const power = toPixels(event) * -0.02
      const change = Math.max(-MOST, Math.min(MOST, power))
      mover.zoom(mover.getScale() * 2 ** change, toPlace(event))
      onZoom()
    },
    options
  )

  let fingers: { distance: number; point: Point; scale: number } | undefined
  /** Decided as they touch, for the page may be whole again before they are lifted. */
  let isForPage = false

  function followFingers(event: TouchEvent) {
    const [first, second, third] = event.touches
    if (first === undefined || second === undefined || third !== undefined) {
      fingers = undefined
      return
    }
    if (event.type === "touchstart") isForPage = isPageZoomed()
    if (isForPage) return
    // The browser has already begun to scroll and does not let anybody else.
    if (!event.cancelable) return
    event.preventDefault()
    const place = toPlace({
      clientX: (first.clientX + second.clientX) / 2,
      clientY: (first.clientY + second.clientY) / 2,
    })
    const distance = Math.hypot(
      first.clientX - second.clientX,
      first.clientY - second.clientY
    )
    if (fingers === undefined) {
      mover.finish()
      fingers = {
        distance,
        point: mover.findPoint(place),
        scale: mover.getScale(),
      }
      return
    }
    mover.hold(
      fingers.point,
      (fingers.scale * distance) / fingers.distance,
      place
    )
    onZoom()
  }

  canvas.addEventListener("touchstart", followFingers, options)
  canvas.addEventListener("touchmove", followFingers, options)
  canvas.addEventListener("touchend", followFingers, options)
  canvas.addEventListener("touchcancel", followFingers, options)

  let startScale = 1

  function followGesture(event: Event) {
    if (event.type === "gesturestart") isForPage = isPageZoomed()
    if (isForPage) return
    event.preventDefault()
    // An iPhone sends it with the touches, which say more.
    if (fingers !== undefined) return
    const gesture = event as GestureEvent
    if (gesture.type === "gesturestart") {
      startScale = mover.getScale()
      return
    }
    mover.zoom(startScale * gesture.scale, toPlace(gesture))
    onZoom()
  }

  canvas.addEventListener("gesturestart", followGesture, options)
  canvas.addEventListener("gesturechange", followGesture, options)
}

function isPageZoomed(): boolean {
  return (window.visualViewport?.scale ?? 1) > 1.01
}

/** Firefox counts a wheel in lines. */
function toPixels({ deltaMode, deltaY }: WheelEvent): number {
  if (deltaMode === WheelEvent.DOM_DELTA_LINE) return deltaY * 16
  if (deltaMode === WheelEvent.DOM_DELTA_PAGE) return deltaY * 100
  return deltaY
}