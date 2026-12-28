import { clientEntry, css, type Handle, on, ref } from "remix/component"

import { Button } from "../../../ui/public/button/component.tsx"
import { hiddenTextStyle } from "../../../ui/public/hidden-text-style.ts"
import { IconMinus } from "../../../ui/public/icon-minus/component.tsx"
import { IconPlus } from "../../../ui/public/icon-plus/component.tsx"
import { toTreeScaleCookie } from "../../../utils/public/tree-scale.ts"
import { dragTree } from "./drag-tree.ts"
import { pinchTree } from "./pinch-tree.ts"
import { writeRangeLimit } from "./range-text.ts"
import { revealNode } from "./reveal-node.ts"
import { findNextScale, isWhole, writeScale } from "./scale-steps.ts"
import { createTreeMover, type TreeMover } from "./tree-mover.ts"
import { type Point, type TreeSize } from "./tree-position.ts"

type Props = {
  /** The middle of the person the tree is around, in the tree at 100 %. */
  anchor: Point
  /** How many persons are in the tree, _18 z 248 osob_. */
  count: string
  name: string
  /** How many generations somebody has chosen to see. */
  range: { ancestors: number; descendants: number }
  /** What the canvas beside it is drawn in. */
  scale: number
  size: TreeSize
}

/** How long the wheel and the fingers have to be still before a screen reader hears the scale. */
const STILL = 500

const CENTRED = "Vycentrováno"

const SIDES = ["ancestors", "descendants"] as const

/** The attribute of a node with the place each key leads to. */
const ARROWS: Record<string, string> = {
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
}

/* As high as `CONTROLS_HEIGHT` beside the panel. Its state is on it for the canvas that follows it. */
const rowStyle = css({
  position: "sticky",
  top: 0,
  zIndex: 1,
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-end",
  gap: "var(--space-2)",
  padding: "var(--space-1) var(--space-4)",
  borderBottom: "1px solid var(--border-default)",
  backgroundColor: "var(--bg-canvas)",
  // Nothing in it would work.
  "@media (scripting: none)": { display: "none" },
  // Under the header.
  "@media (width >= 48rem)": {
    top: "65px",
    padding: "var(--space-2) var(--space-6)",
    // The choice of generations, which stands before it, lies over it (11x).
    "@container tree-column (width >= 640px)": {
      marginTop: "-49px",
      "@media (scripting: none)": {
        display: "flex",
        minHeight: "49px",
        "& > *": { visibility: "hidden" },
      },
    },
  },
})

const scaleStyle = css({
  display: "flex",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-button)",
  backgroundColor: "var(--bg-surface-raised)",
  "& > button": {
    display: "grid",
    placeItems: "center",
    minWidth: "32px",
    height: "30px",
    padding: 0,
    border: 0,
    borderRadius: "calc(var(--radius-button) - 1px)",
    backgroundColor: "transparent",
    color: "var(--text-secondary)",
    font: "var(--type-label)",
    cursor: "pointer",
    "&[data-value]": {
      minWidth: "58px",
      borderInline: "1px solid var(--border-default)",
      borderRadius: 0,
      color: "var(--text-primary)",
    },
    "&:hover": {
      backgroundColor: "var(--bg-canvas)",
      color: "var(--text-primary)",
    },
    "&:active": { backgroundColor: "var(--bg-subtle)" },
    // The ring is over the button beside it.
    "&:focus-visible": { position: "relative", zIndex: 1 },
    '&[aria-disabled="true"]': {
      backgroundColor: "transparent",
      color: "var(--text-faint)",
      cursor: "default",
      "&[data-value]": {
        color: "var(--text-muted)",
        font: "var(--type-hint)",
      },
    },
    "@media (width < 48rem)": {
      minWidth: "44px",
      height: "42px",
      "&[data-value]": { minWidth: "60px" },
    },
  },
})

/**
 * The scale and the way back to the person in the middle (02j, 11p), and all that moves the tree in the
 * canvas after it: the mouse, the wheel, the fingers and the keys (11r, 11t).
 */
export const TreeControls = clientEntry(
  import.meta.url,
  function TreeControls(handle: Handle<Props>) {
    let { scale } = handle.props
    /** The tree that is in the canvas, as far as the island has followed it. */
    let known: Pick<Props, "anchor" | "range" | "size"> = handle.props
    let mover: TreeMover | undefined
    let canMove = false
    // So the page opens, wherever the edges of the tree let it.
    let isCentred = true
    let isHeld = false
    /** The focus is going to a node that the tree will glide to. */
    let isLeading = false
    let announcement = ""
    let stillTimer: ReturnType<typeof setTimeout> | undefined

    function announce(text: string) {
      announcement = text
      void handle.update()
    }

    /** Follows what has become of the canvas. */
    function refresh() {
      if (mover === undefined) return
      const next = { canMove: mover.canMove(), isCentred: mover.isCentred() }
      if (next.canMove === canMove && next.isCentred === isCentred) return
      ;({ canMove, isCentred } = next)
      // The same words again would not be heard.
      if (!isCentred && announcement === CENTRED) announcement = ""
      void handle.update()
    }

    function keepScale() {
      if (mover === undefined) return
      scale = mover.getScale()
      document.cookie = toTreeScaleCookie(scale)
      clearTimeout(stillTimer)
      void handle.update()
    }

    function followZoom() {
      keepScale()
      stillTimer = setTimeout(
        () => announce(`Měřítko ${writeScale(scale)}`),
        STILL
      )
    }

    /** @param place What stays where it is, the middle of the canvas unless said otherwise. */
    function zoom(wanted: number | undefined, place?: Point) {
      if (mover === undefined || wanted === undefined) return
      mover.zoom(wanted, place ?? mover.findMiddle(), "--motion-short")
      keepScale()
      announce(`Měřítko ${writeScale(scale)}`)
    }

    /** Asks at the press, because two may come before the row is drawn again. */
    const step = (direction: "larger" | "smaller", place?: Point) =>
      zoom(findNextScale(scale, direction), place)

    function centre(onEnd?: () => void) {
      if (mover === undefined) return
      if (mover.isCentred()) {
        onEnd?.()
        return
      }
      mover.centre("--motion-long", onEnd)
      announce(CENTRED)
    }

    /** The server has drawn the tree again, with other people in it or with other generations. */
    function followDrawing() {
      if (mover === undefined) return
      const { anchor, count, range, size } = handle.props
      const sides = SIDES.filter((side) => range[side] !== known.range[side])
      const isHigherOver = anchor.top > known.anchor.top
      const isHigherUnder =
        size.height - anchor.top > known.size.height - known.anchor.top
      known = { anchor, range, size }
      mover.keepView(sides.length > 0)
      if (sides.length === 0) return
      // A link to the default range and the history may add on both sides. Then neither goes first.
      if (isHigherOver !== isHigherUnder) {
        // To the edge, because the new generation is the last one there. When it is seen, nothing moves.
        const top = isHigherOver ? -size.height : size.height
        mover.scrollBy({ left: 0, top: top * scale }, "--motion-long")
      }
      const limits = sides.map((side) => writeRangeLimit(side, range[side]))
      announce(`${limits.join(". ")}. V rodokmenu ${count}.`)
    }

    /** Gives the focus to a node without a scroll, because the tree glides to it. */
    function leadTo(node: HTMLElement) {
      isLeading = true
      node.focus({ preventScroll: true })
      isLeading = false
    }

    /** At the edge and where no line leads it does nothing, and the page does not scroll either. */
    function walk(node: HTMLElement, key: string, canvas: HTMLElement) {
      const next = canvas.querySelector<HTMLElement>(
        `[data-place="${node.dataset[ARROWS[key]!]}"]`
      )
      if (next === null || mover === undefined) return
      leadTo(next)
      revealNode(next, canvas, mover, "--motion-short")
    }

    function goHome(canvas: HTMLElement) {
      const anchor = canvas.querySelector<HTMLElement>("[data-is-anchor]")
      if (anchor === null || mover === undefined) return
      const treeMover = mover
      leadTo(anchor)
      centre(() => revealNode(anchor, canvas, treeMover))
    }

    function pressKey(event: KeyboardEvent, canvas: HTMLElement) {
      const { key, target } = event
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (key === "Home") {
        event.preventDefault()
        goHome(canvas)
        return
      }
      const node =
        target instanceof Element
          ? target.closest<HTMLElement>("[data-place]")
          : null
      if (key in ARROWS && node !== null) {
        event.preventDefault()
        walk(node, key, canvas)
        return
      }
      if (key !== "+" && key !== "-") return
      event.preventDefault()
      step(
        key === "+" ? "larger" : "smaller",
        node === null ? undefined : mover?.measureNode(node).middle
      )
    }

    function connect(row: HTMLElement, signal: AbortSignal) {
      const view = row.parentElement
      const canvas = view?.querySelector<HTMLElement>("[data-tree]")
      if (!view || !canvas) return
      const treeMover = createTreeMover({
        canvas,
        getTree: () => ({
          anchor: handle.props.anchor,
          size: handle.props.size,
        }),
        onMove: refresh,
        scale,
      })
      mover = treeMover

      // Safari and Firefox do not open in the middle by CSS yet. Where it has done so, somebody may have
      // moved the tree since.
      if (!CSS.supports("scroll-initial-target", "nearest")) treeMover.centre()

      dragTree({
        canvas,
        mover: treeMover,
        onHold: (isNowHeld) => {
          isHeld = isNowHeld
          void handle.update()
        },
        signal,
      })
      pinchTree({ canvas, mover: treeMover, onZoom: followZoom, signal })
      // A glide would take back what a finger or the scrollbar scrolls.
      view.addEventListener("pointerdown", () => treeMover.finish(), {
        capture: true,
        signal,
      })
      canvas.addEventListener("scroll", refresh, { signal })
      /** The node the focus comes back to with the window, which nobody has moved it to. */
      let waiting: EventTarget | null = null
      canvas.addEventListener(
        "focusout",
        ({ target }) => {
          waiting = document.activeElement === target ? target : null
        },
        { signal }
      )
      canvas.addEventListener(
        "focusin",
        ({ target }) => {
          const isBack = target === waiting
          waiting = null
          if (isLeading || isBack) return
          // A press does not move what is under the pointer. Any other focus is to be seen, also the one a
          // dialog that was closed by a press gives back.
          if (
            target instanceof Element &&
            target.matches(":focus-visible, :not(:hover)")
          ) {
            revealNode(target, canvas, treeMover)
          }
        },
        { signal }
      )
      view.addEventListener("keydown", (event) => pressKey(event, canvas), {
        signal,
      })

      refresh()
      // Whoever was in the middle stays there when the window changes.
      const sizeObserver = new ResizeObserver(() => {
        treeMover.resize()
        if (isCentred && !treeMover.isMoving()) treeMover.centre()
        refresh()
      })
      sizeObserver.observe(canvas)
      const drawingObserver = new MutationObserver(followDrawing)
      drawingObserver.observe(canvas, { attributeFilter: ["style"] })
      signal.addEventListener("abort", () => {
        sizeObserver.disconnect()
        drawingObserver.disconnect()
        clearTimeout(stillTimer)
      })
    }

    return () => {
      // Another tree may be as large as the one before, so its canvas would not tell.
      handle.queueTask(followDrawing)
      const isSmallest = findNextScale(scale, "smaller") === undefined
      const isLargest = findNextScale(scale, "larger") === undefined
      const value = writeScale(scale)
      const isFull = isWhole(scale)
      return (
        <div
          aria-label="Zobrazení rodokmenu"
          data-can-move={canMove ? "" : undefined}
          data-is-held={isHeld ? "" : undefined}
          data-is-small={scale <= 0.9 ? "" : undefined}
          data-tree-controls=""
          mix={[rowStyle, ref(connect)]}
          role="group"
        >
          <div mix={scaleStyle}>
            <button
              aria-disabled={isSmallest ? "true" : undefined}
              aria-label="Oddálit"
              mix={on("click", () => step("smaller"))}
              title="Oddálit (−)"
              type="button"
            >
              <IconMinus />
            </button>
            <button
              aria-disabled={isFull ? "true" : undefined}
              aria-label={
                isFull
                  ? `Měřítko ${value}`
                  : `Měřítko ${value}, nastavit na ${writeScale(1)}`
              }
              data-value=""
              mix={on("click", () => {
                if (!isFull) zoom(1)
              })}
              title={
                isFull
                  ? `Měřítko ${value}`
                  : `Nastavit měřítko na ${writeScale(1)}`
              }
              type="button"
            >
              {value}
            </button>
            <button
              aria-disabled={isLargest ? "true" : undefined}
              aria-label="Přiblížit"
              mix={on("click", () => step("larger"))}
              title="Přiblížit (+)"
              type="button"
            >
              <IconPlus />
            </button>
          </div>
          <Button
            aria-disabled={isCentred ? "true" : undefined}
            mix={on("click", () => centre())}
            size="small"
            title="Vycentrovat (Home)"
          >
            Vycentrovat
            <span mix={hiddenTextStyle}> osobu {handle.props.name}</span>
          </Button>
          <span mix={hiddenTextStyle} role="status">
            {announcement}
          </span>
        </div>
      )
    }
  }
)