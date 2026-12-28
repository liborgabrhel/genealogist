import { css, type Handle } from "remix/component"

import { nameSide, writeRangeLimit } from "./public/range-text.ts"
import { CONTROLS_HEIGHT, WIDE_CANVAS } from "./tree-measures.ts"
import { hrefToTree, LARGEST_RANGE, type TreeView } from "./tree-view.ts"

type Props = { treePersonId: string; view: TreeView }

/*
 * In a narrow canvas it is a row of its own, which leaves with the page. In a wide one it lies on the left of
 * the row with the scale, which comes after it and stands still at the same place (11x, 11y).
 */
const choiceStyle = css({
  display: "flex",
  flexWrap: "wrap",
  gap: "var(--space-2) var(--space-4)",
  padding: "var(--space-2) var(--space-4) var(--space-1)",
  "@media (width >= 48rem)": {
    padding: "var(--space-2) var(--space-6) 0",
    [`@container tree-column (width >= ${WIDE_CANVAS}px)`]: {
      position: "sticky",
      top: "65px",
      zIndex: 2,
      width: "max-content",
      // As high as the row, which goes up over it, so the end of the tree takes both away at once.
      height: `${CONTROLS_HEIGHT}px`,
      paddingBlock: "var(--space-2)",
    },
  },
})

const sideStyle = css({
  display: "inline-flex",
  alignItems: "center",
  gap: "var(--space-2)",
  color: "var(--text-secondary)",
  font: "var(--type-hint)",
  "@media (width < 48rem)": {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: "var(--space-1)",
  },
})

const numbersStyle = css({
  display: "inline-flex",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-button)",
  backgroundColor: "var(--bg-surface-raised)",
  font: "var(--type-label)",
  "& > a": {
    display: "grid",
    placeItems: "center",
    minWidth: "32px",
    height: "30px",
    borderRadius: "calc(var(--radius-button) - 1px)",
    color: "var(--text-secondary)",
    fontVariantNumeric: "tabular-nums",
    textDecoration: "none",
    "&:hover": {
      backgroundColor: "var(--bg-canvas)",
      color: "var(--text-primary)",
    },
    "&:active": { backgroundColor: "var(--bg-subtle)" },
    // The ring is over the number beside it.
    "&:focus-visible": { position: "relative", zIndex: 1 },
    "&[aria-current]": {
      backgroundColor: "var(--accent-subtle)",
      boxShadow: "inset 0 0 0 1px var(--accent-solid)",
      color: "var(--accent-text)",
    },
    "@media (width < 48rem)": { minWidth: "44px", height: "42px" },
  },
})

const SIDES = ["ancestors", "descendants"] as const

/**
 * How many generations the tree has at most (02k, 11x). Each number is a link, the chosen one too, so that
 * whoever has pressed it does not lose the focus.
 */
export function GenerationChoice(handle: Handle<Props>) {
  return () => {
    const { treePersonId, view } = handle.props
    return (
      <div mix={choiceStyle}>
        {SIDES.map((side) => (
          <div aria-label={nameSide(side)} mix={sideStyle} role="group">
            <span aria-hidden="true">{nameSide(side)}</span>
            <span mix={numbersStyle}>
              {Array.from({ length: LARGEST_RANGE[side] }, (_, index) => {
                const generations = index + 1
                const name = writeRangeLimit(side, generations)
                return (
                  <a
                    aria-current={
                      generations === view[side] ? "true" : undefined
                    }
                    aria-label={name}
                    data-rmx-reset-focus="manual"
                    data-rmx-reset-scroll="manual"
                    href={hrefToTree(treePersonId, {
                      ...view,
                      [side]: generations,
                    })}
                    title={name}
                  >
                    {generations}
                  </a>
                )
              })}
            </span>
          </div>
        ))}
      </div>
    )
  }
}