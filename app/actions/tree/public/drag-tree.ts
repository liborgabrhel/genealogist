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
  let press: { left: number; pointerId: number; top: number } | undefined
  /** How the canvas would be scrolled with the pointer at its corner. */
  let hold = { left: 0, scale: 1, top: 0 }
  let isHeld = false

  function takeHold({ clientX, clientY }: PointerEvent) {
    const { left, scale, top } = mover.getView()
    hold = { left: left + clientX, scale, top: top + clientY }
  }

  function letGo() {
    press = undefined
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
      press = {
        left: event.clientX,
        pointerId: event.pointerId,
        top: event.clientY,
      }
      takeHold(event)
    },
    { signal }
  )
  // On the window, because a quick hand is out of the canvas before it has gone the distance.
  window.addEventListener(
    "pointermove",
    (event) => {
      if (press?.pointerId !== event.pointerId) return
      // The button was let go where nobody told us.
      if (event.buttons % 2 === 0) {
        letGo()
        return
      }
      const { clientX, clientY } = event
      if (!isHeld) {
        const distance = Math.hypot(clientX - press.left, clientY - press.top)
        if (distance < DRAG_DISTANCE) return
        isHeld = true
        canvas.setPointerCapture(event.pointerId)
        onHold(true)
      }
      // A wheel or a key has zoomed the tree in the hand.
      if (hold.scale !== mover.getScale()) takeHold(event)
      mover.scrollTo({ left: hold.left - clientX, top: hold.top - clientY })
    },
    { signal }
  )
  window.addEventListener(
    "pointerup",
    (event) => {
      if (press?.pointerId !== event.pointerId) return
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
      if (press !== undefined) event.preventDefault()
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