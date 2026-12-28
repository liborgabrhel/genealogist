import { clientEntry, css, type Handle, ref } from "remix/component"

import { measureThumb, type ScrolledArea, toScroll } from "./rail-thumb.ts"

/* It takes no room, and lies in the margin the tree has at the edge. */
const placeStyle = css({ position: "relative", height: 0 })

const railStyle = css({
  position: "absolute",
  right: 0,
  width: "14px",
  "& > span": {
    position: "absolute",
    right: "3px",
    width: "8px",
    borderRadius: "var(--radius-round)",
    backgroundColor: "var(--text-faint)",
  },
  "&:hover > span": {
    right: "2px",
    width: "10px",
    backgroundColor: "var(--text-muted)",
  },
  // A finger moves the tree itself, so here it only says that the tree goes on.
  "@media (pointer: coarse)": {
    pointerEvents: "none",
    "& > span, &:hover > span": { right: "2px", width: "4px" },
  },
})

/**
 * The scrollbar at the right edge of a tree higher than its canvas (02k, 11z). It is always seen, where the
 * browser hides its own, and the wheel over it still goes to the page. A screen reader and the keyboard have
 * the arrows instead.
 */
export const TreeRail = clientEntry(
  import.meta.url,
  function TreeRail(handle: Handle) {
    let canvas: HTMLElement | undefined
    let area: ScrolledArea = { height: 0, scrollHeight: 0, scrollTop: 0 }
    /** The scrollbar at the foot of the canvas, where it takes up space. */
    let foot = 0

    function refresh() {
      if (canvas === undefined) return
      const { clientHeight: height, scrollHeight, scrollTop } = canvas
      area = { height, scrollHeight, scrollTop }
      foot = canvas.offsetHeight - height
      void handle.update()
    }

    function connect(place: HTMLElement, signal: AbortSignal) {
      const tree = place.previousElementSibling
      if (!(tree instanceof HTMLElement)) return
      canvas = tree
      tree.addEventListener("scroll", refresh, { signal })
      const sizeObserver = new ResizeObserver(refresh)
      sizeObserver.observe(tree)
      // The scale, and the height of another tree.
      const drawingObserver = new MutationObserver(refresh)
      drawingObserver.observe(tree, { attributeFilter: ["style"] })
      signal.addEventListener("abort", () => {
        sizeObserver.disconnect()
        drawingObserver.disconnect()
      })
      refresh()
    }

    function slide(rail: HTMLElement, signal: AbortSignal) {
      let hold: { scrollTop: number; top: number } | undefined

      rail.addEventListener(
        "pointerdown",
        (event) => {
          if (event.button !== 0 || canvas === undefined) return
          event.preventDefault()
          const thumb = rail.firstElementChild!.getBoundingClientRect()
          const { clientY } = event
          if (clientY < thumb.top || clientY > thumb.bottom) {
            // Past the thumb it goes by as much as is seen.
            const direction = clientY < thumb.top ? -1 : 1
            canvas.scrollBy({
              behavior: "instant",
              top: direction * area.height,
            })
            return
          }
          hold = { scrollTop: canvas.scrollTop, top: clientY }
          rail.setPointerCapture(event.pointerId)
        },
        { signal }
      )
      rail.addEventListener(
        "pointermove",
        ({ clientY }) => {
          if (hold === undefined || canvas === undefined) return
          canvas.scrollTo({
            behavior: "instant",
            top: hold.scrollTop + toScroll(clientY - hold.top, area),
          })
        },
        { signal }
      )
      rail.addEventListener("lostpointercapture", () => (hold = undefined), {
        signal,
      })
    }

    return () => {
      const thumb = measureThumb(area)
      return (
        <div
          aria-hidden="true"
          data-tree-rail=""
          mix={[placeStyle, ref(connect)]}
        >
          {thumb !== null && (
            <div
              mix={[railStyle, ref(slide)]}
              style={{ bottom: `${foot}px`, height: `${area.height}px` }}
            >
              <span
                style={{ top: `${thumb.top}px`, height: `${thumb.height}px` }}
              />
            </div>
          )}
        </div>
      )
    }
  }
)