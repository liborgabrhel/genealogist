import { limitTreeScale } from "../../../utils/public/tree-scale.ts"
import { glide, type Motion, wantsLessMotion } from "./glide.ts"
import {
  type Canvas,
  findPlace,
  findPoint,
  isLargerThan,
  limitView,
  measureMargin,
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

export type TreeMover = ReturnType<typeof createTreeMover>

/**
 * Scrolls the canvas and sets the scale of the tree in it. A move that comes while another one runs
 * starts from its end.
 */
export function createTreeMover({ canvas, getTree, onMove, scale }: Options) {
  let tree = getTree()
  let view: View = { left: canvas.scrollLeft, top: canvas.scrollTop, scale }
  /** Where a running move ends. */
  let goal: View | undefined
  let stop: (() => void) | undefined

  /** How high the canvas is with the tree that is known, which the server may have drawn anew since. */
  let height = canvas.clientHeight

  const measure = (): Canvas => ({
    anchor: tree.anchor,
    height,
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
    if (goal === undefined) return
    const end = goal
    goal = undefined
    stop?.()
    show(end)
  }

  function move(
    findView: (progress: number) => View,
    motion?: Motion,
    onEnd?: () => void
  ) {
    const end = findView(1)
    if (motion === undefined || wantsLessMotion()) {
      show(end)
      onEnd?.()
      return
    }
    goal = end
    stop = glide(
      canvas,
      motion,
      (progress) => show(findView(progress)),
      () => {
        goal = undefined
        onEnd?.()
      }
    )
  }

  const findMiddle = (): Point => ({
    left: canvas.clientWidth / 2,
    top: height / 2,
  })
  const findCentre = () =>
    viewPoint(measure(), view.scale, tree.anchor, findMiddle())

  const isAt = ({ left, top }: View) =>
    Math.abs(left - view.left) < 2 && Math.abs(top - view.top) < 2

  return {
    finish,
    /** The view once a running move ends. */
    getView: () => goal ?? readView(),
    getScale: () => goal?.scale ?? view.scale,
    canMove: () => isLargerThan(measure(), view.scale),
    isMoving: () => goal !== undefined,

    /** The window is another one, and the canvas with it. */
    resize() {
      height = canvas.clientHeight
    },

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

    /** Says how far it has gone or is going, because the tree ends somewhere. */
    scrollBy({ left, top }: Point, motion?: Motion): Point {
      finish()
      const start = readView()
      const end = limitView(measure(), {
        ...start,
        left: start.left + left,
        top: start.top + top,
      })
      move((progress) => mix(start, end, progress), motion)
      return { left: end.left - start.left, top: end.top - start.top }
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
     * it: in its scale, which may be the one of another tab, and with somebody new or gone. A new generation
     * over the person moves them down, and where the canvas does not scroll that far, the page goes along.
     *
     * @param isOtherRange Somebody has chosen the generations in the row over the canvas. The page stands
     * still then, and so does the person, also where the middle of the canvas is elsewhere now (11z).
     */
    keepView(isOtherRange = false) {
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
      const isInMiddle = isAt(findCentre())
      const place = findPlace(measure(), view, anchor)
      tree = next
      height = canvas.clientHeight
      show(
        viewPoint(
          measure(),
          view.scale,
          next.anchor,
          isInMiddle && !isOtherRange ? findMiddle() : place
        )
      )
      if (isOtherRange) return
      const { top } = findPlace(measure(), view, next.anchor)
      scrollPageWith(canvas, top - place.top)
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
        measure(),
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

/** Scrolls the page only as far as the canvas goes with it: beside a longer panel it stands still (11l). */
function scrollPageWith(canvas: Element, by: number) {
  if (Math.abs(by) < 1) return
  const scroll = (top: number) => scrollBy({ behavior: "instant", top })
  const pageStart = scrollY
  const canvasStart = canvas.getBoundingClientRect().top
  scroll(by)
  const moved = canvasStart - canvas.getBoundingClientRect().top
  scroll(moved - (scrollY - pageStart))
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
  measures: Canvas,
  scale: number
) {
  const { size } = measures
  const surface = canvas.firstElementChild!.getBoundingClientRect()
  const box = node.getBoundingClientRect()
  // The surface fills the canvas where the tree does not.
  const surfaceWidth = Math.max(size.width, measures.width / scale)
  const across = surfaceWidth / surface.width
  const down = size.height / surface.height
  return {
    height: box.height * down,
    middle: {
      left:
        (box.left + box.width / 2 - surface.left) * across -
        measureMargin(measures, scale).left / scale,
      top: (box.top + box.height / 2 - surface.top) * down,
    },
    width: box.width * across,
  }
}