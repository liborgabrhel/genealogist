import { css, type Handle, type RemixNode } from "remix/component"

import { routes } from "../../routes.ts"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { onStyles, trackStyles } from "../../ui/public/switch-track.ts"
import { writeCount } from "../../utils/public/count-text.ts"
import { toTreeViewParams, type TreeView } from "./tree-view.ts"

type Props = {
  /** A sample of what it turns on, and the word for it. */
  children: RemixNode
  /** How many persons in the tree it is about, whether it is on or not. */
  count?: number
  isOn: boolean
  /** What it does, for a screen reader, after the word. */
  purpose: string
  title?: string
  treePersonId: string
  /** What the tree shows once it is pressed. */
  view: TreeView
}

const buttonStyle = css({
  display: "flex",
  alignItems: "center",
  gap: "var(--space-2)",
  minHeight: "32px",
  padding: 0,
  border: 0,
  borderRadius: "var(--radius-button)",
  backgroundColor: "transparent",
  color: "inherit",
  font: "inherit",
  textAlign: "start",
  cursor: "pointer",
  "&:hover": { color: "var(--text-primary)" },
  "& > b": { fontWeight: 600, fontVariantNumeric: "tabular-nums" },
  "@media (width < 48rem)": { width: "100%", minHeight: "44px" },
})

const trackStyle = css({
  ...trackStyles,
  '[aria-checked="true"] > &': onStyles,
  "@media (width < 48rem)": { marginLeft: "auto" },
})

/**
 * Turns something in the tree on or off from the legend (02l, 11ab). It sends a form that opens the same tree,
 * so it works without a script and the address keeps it.
 */
export function LegendSwitch(handle: Handle<Props>) {
  return () => {
    const { children, count, isOn, purpose, title, treePersonId, view } =
      handle.props
    return (
      <form
        action={routes.tree.index.href({ treePersonId })}
        data-rmx-reset-focus="manual"
        data-rmx-reset-scroll="manual"
      >
        <button
          aria-checked={isOn ? "true" : "false"}
          mix={buttonStyle}
          role="switch"
          title={title}
          type="submit"
        >
          {children}
          <span mix={hiddenTextStyle}>, {purpose}</span>
          {count !== undefined && (
            <>
              <b aria-hidden="true">{count}</b>
              <span mix={hiddenTextStyle}>
                , {writeCount(count, ["osoba", "osoby", "osob"])}
              </span>
            </>
          )}
          <span aria-hidden="true" mix={trackStyle} />
        </button>
        {/* After the button, which keeps the focus only while it is the first there. */}
        {Object.entries(toTreeViewParams(view)).map(([name, value]) => (
          <input key={name} name={name} type="hidden" value={value} />
        ))}
      </form>
    )
  }
}