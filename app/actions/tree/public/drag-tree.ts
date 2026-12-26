import { type TreeMover } from "./tree-mover.ts"

/** A hand moves a little when it clicks. From here on it drags (11r). */
const DRAG_DISTANCE = 4

type Options = {
  canvas: HTMLElement
  /** The tree is held, or let go. */
  onHold: (isHeld: boolean) => void
  mover: TreeMover
  signal: AbortSignal
}

/**
 * Lets the mouse take the tree anywhere, a node too, and move it. A finger does it by itself, because the
 * canvas scrolls.
 */
export function dragTree({ canvas, mover, onHold, signal }: Options) {
  let start: { left: number; pointerId: number; top: number } | undefined
  let isHeld = false

  function letGo() {
    start = undefined
    if (!isHeld) return
    isHeld = false
    onHold(false)
  }

  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return
      // On a Mac it opens the menu of a link.
      if (event.ctrlKey || !mover.canMove() || isOnScrollbar(event)) return
      mover.finish()
      const view = mover.getView()
      start = {
        left: view.left + event.clientX,
        pointerId: event.pointerId,
        top: view.top + event.clientY,
      }
    },
    { signal }
  )
  // On the window, because a quick hand is out of the canvas before it has gone the distance.
  window.addEventListener(
    "pointermove",
    (event) => {
      if (start?.pointerId !== event.pointerId) return
      // The button was let go where nobody told us.
      if (event.buttons % 2 === 0) {
        letGo()
        return
      }
      const view = mover.getView()
      const left = start.left - event.clientX
      const top = start.top - event.clientY
      if (!isHeld) {
        if (Math.hypot(left - view.left, top - view.top) < DRAG_DISTANCE) return
        isHeld = true
        canvas.setPointerCapture(event.pointerId)
        onHold(true)
      }
      mover.scrollTo({ left, top })
    },
    { signal }
  )
  window.addEventListener(
    "pointerup",
    (event) => {
      if (start?.pointerId !== event.pointerId) return
      if (isHeld) ignoreClick()
      letGo()
    },
    { signal }
  )
  window.addEventListener("pointercancel", letGo, { signal })
  // A link would be dragged away as a link.
  canvas.addEventListener(
    "dragstart",
    (event) => {
      if (start !== undefined) event.preventDefault()
    },
    { signal }
  )

  const isOnScrollbar = ({ clientY }: PointerEvent) =>
    clientY >= canvas.getBoundingClientRect().top + canvas.clientHeight
}

/** The click that ends a drag comes right after it, or not at all. */
function ignoreClick() {
  const controller = new AbortController()
  window.addEventListener(
    "click",
    (event) => {
      event.preventDefault()
      event.stopPropagation()
    },
    { capture: true, once: true, signal: controller.signal }
  )
  setTimeout(() => controller.abort())
}