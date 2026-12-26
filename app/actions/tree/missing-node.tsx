import { css, type Handle } from "remix/component"

import { type PersonInFamily } from "../../data/relationships.server.ts"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { nodeFaceStyle, nodeStyle } from "./node-style.ts"

type Props = {
  /** Whose parent the archive does not have. */
  child: PersonInFamily
  /** The other parent is there. */
  hasOther: boolean
  style: { left: string; top: string }
}

const signStyle = css({
  display: "inline-flex",
  flex: "none",
  alignItems: "center",
  justifyContent: "center",
  width: "30px",
  height: "30px",
  border: "1px dashed var(--text-faint)",
  borderRadius: "var(--radius-node-man) var(--radius-node-woman)",
  color: "var(--text-muted)",
  font: "var(--type-initials)",
})

const wordsStyle = css({ minWidth: 0, font: "var(--type-node-missing)" })

/**
 * The place of a parent the archive does not have (11j). It never says which of the two: that the one who
 * is there is a man does not say the other is a woman.
 */
export function MissingNode(handle: Handle<Props>) {
  return () => {
    const { child, hasOther, style } = handle.props
    const name = writePersonName(child.first_name, child.last_name)
    return (
      <div
        data-is-missing=""
        data-shape="unstated"
        mix={nodeStyle}
        style={style}
      >
        <span aria-hidden="true" mix={nodeFaceStyle}>
          <span mix={signStyle}>?</span>
          <span mix={wordsStyle}>
            {hasOther ? "Další rodič neuveden" : "Rodič neuveden"}
          </span>
        </span>
        <span mix={hiddenTextStyle}>
          {hasOther
            ? `U osoby ${name} není uveden další rodič.`
            : `U osoby ${name} nejsou uvedeni rodiče.`}
        </span>
      </div>
    )
  }
}