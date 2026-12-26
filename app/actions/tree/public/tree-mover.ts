import { limitTreeScale } from "../../../utils/public/tree-scale.ts"
import {
  type Canvas,
  findPlace,
  findPoint,
  isLargerThan,
  limitView,
  type Point,
  type TreeSize,
  type View,
  viewPoint,
} from "./tree-position.ts"

export type DrawnTree = {
  /** The middle of the person the tree is around. */
  anchor: Point
  size: TreeSize
}

type Options = {
  canvas: HTMLElement
  /** The tree that is in the canvas now. A dialog over it may have changed it. */
  getTree: () => DrawnTree
  /** The view is another one. */
  onMove: () => void
  scale: number
}

/** Lengths of `motion.css` (11r). What the hand does itself has none. */
type Motion = "--motion-short" | "--motion-long"

export type TreeMover = ReturnType<typeof createTreeMover>

/**
 * Scrolls the canvas and sets the scale of the tree in it. A move that comes while another one runs
 * starts from its end.
 */
export function createTreeMover({ canvas, getTree, onMove, scale }: Options) {
  let tree = getTree()
  let view: View = { left: canvas.scrollLeft, top: canvas.scrollTop, scale }
  let running: { animation: Animation; end: View } | undefined

  const measure = (): Canvas => ({
    size: tree.size,
    width: canvas.clientWidth,
  })

  /** The browser rounds how far it scrolls, which would add up over a pinch. */
  function readView(): View {
    const { scrollLeft: left, scrollTop: top } = canvas
    if (Math.abs(left - view.left) > 1 || Math.abs(top - view.top) > 1) {
      view = { ...view, left, top }
    }
    return view
  }

  function show(next: View) {
    view = next
    canvas.style.setProperty("--tree-scale", String(next.scale))
    canvas.scrollTo({ behavior: "instant", left: next.left, top: next.top })
    onMove()
  }

  /** Puts the tree where a running move would have ended. */
  function finish() {
    if (running === undefined) return
    const { animation, end } = running
    running = undefined
    animation.cancel()
    show(end)
  }

  /** CSS cannot do it, because the scale and the scroll have to change in the same frame. */
  function move(
    findView: (progress: number) => View,
    motion?: Motion,
    onEnd?: () => void
  ) {
    const end = findView(1)
    if (
      motion === undefined ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      show(end)
      onEnd?.()
      return
    }
    const style = getComputedStyle(canvas)
    const animation = canvas.animate([], {
      duration: Number.parseFloat(style.getPropertyValue(motion)),
      easing: style.getPropertyValue("--ease-change"),
    })
    const own = { animation, end }
    running = own
    const step = () => {
      if (running !== own) return
      if (animation.playState === "finished" || !canvas.isConnected) {
        finish()
        onEnd?.()
        return
      }
      show(findView(animation.effect?.getComputedTiming().progress ?? 0))
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }

  const findMiddle = (): Point => ({
    left: canvas.clientWidth / 2,
    top: tree.size.height / 2,
  })
  const findCentre = () =>
    viewPoint(measure(), view.scale, tree.anchor, findMiddle())

  const isAt = ({ left, top }: View) =>
    Math.abs(left - view.left) < 2 && Math.abs(top - view.top) < 2

  return {
    finish,
    /** The view once a running move ends. */
    getView: () => running?.end ?? readView(),
    getScale: () => running?.end.scale ?? view.scale,
    canMove: () => isLargerThan(measure(), view.scale),

    /** The person is in the middle, or as near to it as the edges of the tree let them. */
    isCentred() {
      readView()
      return isAt(findCentre())
    },

    /** @param onEnd Is not called when somebody moves the tree elsewhere before that. */
    centre(motion?: Motion, onEnd?: () => void) {
      finish()
      const start = readView()
      const end = findCentre()
      move((progress) => mix(start, end, progress), motion, onEnd)
    },

    /** Scrolls to a place, or as far as the tree goes. */
    scrollTo({ left, top }: Point) {
      finish()
      show(limitView(measure(), { ...view, left, top }))
    },

    scrollBy({ left, top }: Point) {
      finish()
      const start = readView()
      show(
        limitView(measure(), {
          ...start,
          left: start.left + left,
          top: start.top + top,
        })
      )
    },

    /** Changes the scale around a place of the canvas: what is seen there stays there. */
    zoom(wanted: number, place: Point, motion?: Motion) {
      finish()
      const start = readView()
      const end = limitTreeScale(wanted)
      const point = findPoint(measure(), start, place)
      move(
        (progress) =>
          viewPoint(
            measure(),
            progress === 1 ? end : start.scale + (end - start.scale) * progress,
            point,
            place
          ),
        motion
      )
    },

    /**
     * Leaves what is seen as it was when the server has drawn the same tree again, under a dialog or after
     * it: in its scale, which may be the one of another tab, and with somebody new or gone.
     */
    keepView() {
      const { anchor } = tree
      const next = getTree()
      const isSame =
        next.anchor.left === anchor.left &&
        next.anchor.top === anchor.top &&
        next.size.height === tree.size.height &&
        next.size.width === tree.size.width
      const drawn = Number(canvas.style.getPropertyValue("--tree-scale"))
      if (isSame && drawn === view.scale) return
      finish()
      const place = isAt(findCentre())
        ? undefined
        : findPlace(measure(), view, anchor)
      tree = next
      show(viewPoint(measure(), view.scale, next.anchor, place ?? findMiddle()))
    },

    /** Puts a point of the tree at a place of the canvas, for two fingers that move and pinch at once. */
    hold(point: Point, wanted: number, place: Point) {
      finish()
      show(viewPoint(measure(), limitTreeScale(wanted), point, place))
    },

    findMiddle,
    findPoint: (place: Point) => findPoint(measure(), readView(), place),

    /** Where in the canvas a node is seen, and how large. */
    measureNode(node: Element) {
      finish()
      const { height, middle, width } = measureNode(
        node,
        canvas,
        tree.size,
        view.scale
      )
      return {
        height: height * view.scale,
        middle: findPlace(measure(), readView(), middle),
        width: width * view.scale,
      }
    },
  }
}

const mix = (start: View, end: View, progress: number): View => ({
  left: start.left + (end.left - start.left) * progress,
  top: start.top + (end.top - start.top) * progress,
  scale: end.scale,
})

/**
 * A node in the tree at 100 %. Safari measures an element under `zoom` in another way, but the one it stands
 * in alike, so only their ratio is taken.
 */
function measureNode(
  node: Element,
  canvas: Element,
  { height, width }: TreeSize,
  scale: number
) {
  const surface = canvas.firstElementChild!.getBoundingClientRect()
  const box = node.getBoundingClientRect()
  // The surface fills the canvas where the tree does not.
  const surfaceWidth = Math.max(width, canvas.clientWidth / scale)
  const across = surfaceWidth / surface.width
  const down = height / surface.height
  return {
    height: box.height * down,
    middle: {
      left:
        (box.left + box.width / 2 - surface.left) * across -
        (surfaceWidth - width) / 2,
      top: (box.top + box.height / 2 - surface.top) * down,
    },
    width: box.width * across,
  }
}