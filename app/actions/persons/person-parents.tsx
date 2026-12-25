import { css, type Handle } from "remix/component"

import { type Relative } from "../../data/relationships.server.ts"
import { writePersonName } from "../../utils/public/person-name.ts"

/* Each on a line of its own in the wide table, whose heading says the word that a stacked row needs. */
const parentsStyle = css({
  color: "var(--text-secondary)",
  "& > span": {
    display: "inline-block",
    maxWidth: "100%",
    overflowWrap: "anywhere",
  },
  "& > [data-is-label], & > [data-is-missing]": { color: "var(--text-muted)" },
  "@container (width >= 960px)": {
    "& > span": { display: "block" },
    "& > [data-is-label]": { display: "none" },
  },
})

/** The known parents of a person. One alone says that another is not in the archive (12o). */
export function PersonParents(handle: Handle<{ parents: Relative[] }>) {
  return () => {
    const { parents } = handle.props
    if (parents.length === 0) {
      return (
        <div mix={parentsStyle}>
          <span data-is-missing="">rodiče neuvedeni</span>
        </div>
      )
    }
    const isAlone = parents.length === 1
    return (
      <div mix={parentsStyle}>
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
      </div>
    )
  }
}