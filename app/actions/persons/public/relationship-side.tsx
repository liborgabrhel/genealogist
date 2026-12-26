import { css, type Handle } from "remix/component"

import { hiddenTextStyle } from "../../../ui/public/hidden-text-style.ts"
import { writePersonName } from "../../../utils/public/person-name.ts"
import { type RelationshipType } from "../../../utils/public/relationship-types.ts"
import { writeRelationship } from "../../../utils/public/relationship-words.ts"
import { type PreviewedPerson } from "./typed-person.ts"

type Props = {
  /** They are written down with the relationship. */
  isNew?: boolean
  otherName: string
  person: PreviewedPerson
  /** What they are to the other one. */
  type: RelationshipType
}

/** What holds a relationship told from both sides, under a `<span>` that names it (14a, 14x). */
export const sidesStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-1)",
  padding: "10px 14px var(--space-3)",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-row)",
  backgroundColor: "var(--bg-canvas)",
  color: "var(--text-primary)",
  "& > span": { color: "var(--text-secondary)", font: "var(--type-label)" },
})

/** The look of the list of both sides, for a `css()` that may add to it. */
export const SIDE_LIST = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-1)",
  margin: 0,
  padding: 0,
  listStyle: "none",
  "& > li": {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: "0 var(--space-2)",
  },
  "& > li > *": { minWidth: 0, overflowWrap: "anywhere" },
  "& > li > strong": { font: "var(--type-name)" },
  "& [data-is-years]": {
    color: "var(--text-muted)",
    font: "var(--type-detail)",
    fontVariantNumeric: "tabular-nums",
  },
  "& [data-is-incomplete]": { color: "var(--warning-strong)" },
  "& [data-is-new]": {
    padding: "0 var(--space-2)",
    border: "1px solid currentColor",
    borderRadius: "var(--radius-round)",
    color: "var(--accent-text)",
    font: "var(--type-button-small)",
  },
  "@media (width < 48rem)": {
    "& [data-is-relationship]": { flexBasis: "100%" },
  },
} as const

/** Who one of the two is and what they are to the other. */
export function RelationshipSide(handle: Handle<Props>) {
  return () => {
    const { isNew = false, otherName, person, type } = handle.props
    const { firstName, gender, lastName, years } = person
    return (
      <>
        <strong>{writePersonName(firstName, lastName)}</strong>
        <span
          data-is-incomplete={years.isIncomplete ? "" : undefined}
          data-is-years=""
        >
          <span aria-hidden="true">{years.text}</span>
          <span mix={hiddenTextStyle}>{years.spoken}</span>
        </span>
        {isNew && <span data-is-new="">nová osoba</span>}
        <span data-is-relationship="">
          {writeRelationship(type, gender, otherName)}
        </span>
      </>
    )
  }
}