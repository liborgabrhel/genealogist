import { css, type Handle } from "remix/component"

import { type Relative } from "../../data/relationships.server.ts"
import { writePersonName } from "../../utils/person-name.ts"

/* Each on a line of its own in the table, whose heading says the word that a stacked row needs. */
const cellStyle = css({
  color: "var(--text-secondary)",
  "& > span": {
    display: "inline-block",
    maxWidth: "100%",
    overflowWrap: "anywhere",
  },
  "& > [data-is-label], & > [data-is-missing]": { color: "var(--text-muted)" },
  "@container (width >= 900px)": {
    "& > span": { display: "block" },
    "& > [data-is-label]": { display: "none" },
  },
})

/** The known parents in a row of the list. One alone says that another is not in the archive (12o). */
export function ParentsCell(handle: Handle<{ parents: Relative[] }>) {
  return () => {
    const { parents } = handle.props
    if (parents.length === 0) {
      return (
        <td mix={cellStyle} role="cell">
          <span data-is-missing="">rodiče neuvedeni</span>
        </td>
      )
    }
    const isAlone = parents.length === 1
    return (
      <td mix={cellStyle} role="cell">
        <span data-is-label="">{isAlone ? "rodič:" : "rodiče:"}</span>{" "}
        {parents.map(({ first_name, last_name }, index) => (
          <>
            <span>
              {writePersonName(first_name, last_name)}
              {(isAlone || index < parents.length - 1) && ","}
            </span>{" "}
          </>
        ))}
        {isAlone && <span data-is-missing="">další rodič neuveden</span>}
      </td>
    )
  }
}