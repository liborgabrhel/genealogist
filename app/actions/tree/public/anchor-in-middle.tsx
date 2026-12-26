import { clientEntry, ref } from "remix/component"

/**
 * Scrolls the tree it stands in so that the anchor is in the middle. CSS does it by itself with
 * `scroll-initial-target`, but Safari and Firefox do not have that yet.
 */
export const AnchorInMiddle = clientEntry(
  import.meta.url,
  function AnchorInMiddle() {
    return () => (
      <span
        hidden
        mix={ref((element) => {
          const canvas = element.closest<HTMLElement>("[data-tree]")
          const anchor =
            canvas?.querySelector<HTMLElement>("[data-is-anchor]") ?? null
          if (canvas === null || anchor === null) return
          canvas.scrollTo({
            behavior: "instant",
            left:
              anchor.offsetLeft + (anchor.offsetWidth - canvas.clientWidth) / 2,
          })
        })}
      />
    )
  }
)