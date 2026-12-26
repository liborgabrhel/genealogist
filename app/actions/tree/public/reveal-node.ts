import { glide, type Motion, wantsLessMotion } from "./glide.ts"
import { type TreeMover } from "./tree-mover.ts"

/** Between a node with the focus and the edge of what is seen, in the canvas and in the window (11t). */
const CANVAS_SPACE = 24
const WINDOW_SPACE = 16

/**
 * Scrolls the canvas and the page as little as it takes to see the whole of a node. The browser would do it
 * by itself, but it does not count with a tree that stands still while the page scrolls (11l).
 */
export function revealNode(
  node: Element,
  canvas: Element,
  mover: TreeMover,
  motion?: Motion
) {
  // What is measured in the middle of a glide would be elsewhere at its end.
  finishPage?.()
  const { height, middle, width } = mover.measureNode(node)
  const shift = mover.scrollBy(
    {
      left: findShift(
        middle.left,
        width / 2 + CANVAS_SPACE,
        canvas.clientWidth
      ),
      top: findShift(
        middle.top,
        height / 2 + CANVAS_SPACE,
        canvas.clientHeight
      ),
    },
    motion
  )

  const { top: canvasTop } = canvas.getBoundingClientRect()
  const nodeMiddle = canvasTop + middle.top - shift.top
  const top = nodeMiddle - height / 2
  const bottom = nodeMiddle + height / 2
  const { scrollPaddingBottom, scrollPaddingTop } = getComputedStyle(
    document.documentElement
  )
  // The padding has the space in it already.
  const firstTop = Number.parseFloat(scrollPaddingTop) || WINDOW_SPACE
  const lastBottom =
    innerHeight - (Number.parseFloat(scrollPaddingBottom) || WINDOW_SPACE)
  if (top < firstTop) {
    scrollPage(top - measureStuck(canvas) - firstTop, canvas, motion)
  } else if (bottom > lastBottom) {
    scrollPage(bottom - lastBottom, canvas, motion)
  }
}

/** How far to scroll for a stretch around the middle to be between 0 and the size. */
function findShift(middle: number, half: number, size: number): number {
  // What is larger than the canvas has at least its middle in it.
  if (half * 2 > size) return middle - size / 2
  if (middle < half) return middle - half
  return Math.max(0, middle + half - size)
}

/** How far under its own place the tree stands beside a longer panel. The page has to go that much more. */
function measureStuck(canvas: Element): number {
  const column = canvas.closest("[data-tree-column]")
  const parts = column?.parentElement
  if (!column || !parts) return 0
  return column.getBoundingClientRect().top - parts.getBoundingClientRect().top
}

/** There is one page, whichever tree is in it. */
let finishPage: (() => void) | undefined

function scrollPage(by: number, canvas: Element, motion?: Motion) {
  const start = scrollY
  const show = (progress: number) => {
    // The glide ends also when another page is here, which has a scroll of its own.
    if (!canvas.isConnected) return
    scrollTo({ behavior: "instant", top: start + by * progress })
  }
  if (motion === undefined || wantsLessMotion()) {
    show(1)
    return
  }
  const stop = glide(canvas, motion, show, () => {
    finishPage = undefined
  })
  finishPage = () => {
    finishPage = undefined
    stop()
    show(1)
  }
}