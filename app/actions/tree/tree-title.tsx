import { css, type Handle } from "remix/component"

import { type PersonInFamily } from "../../data/relationships.server.ts"
import { routes } from "../../routes.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { PersonYears } from "../persons/person-years.tsx"

type Props = {
  anchor: PersonInFamily
  /** What stands for a missing first name. */
  description?: string
}

const titleStyle = css({
  flex: "1 1 180px",
  minWidth: 0,
  // On the line of the larger title beside it.
  margin: "3px 0 0",
  color: "var(--text-secondary)",
  overflowWrap: "anywhere",
  // Under the title and the count, with a line of its own for a long name (11y).
  "@media (width < 48rem)": { order: 1, flexBasis: "100%" },
  "& > a": {
    position: "relative",
    color: "var(--text-primary)",
    fontWeight: 600,
    textDecorationColor: "var(--border-strong)",
    textUnderlineOffset: "4px",
    "&:hover": {
      color: "var(--accent-hover)",
      textDecorationColor: "currentColor",
    },
    // As high as a finger needs.
    "&::before": {
      content: '""',
      position: "absolute",
      inset: "-11px 0",
    },
  },
})

/** Whose tree it is, beside the title of the page, with the way to the person (11e). */
export function TreeTitle(handle: Handle<Props>) {
  return () => {
    const { anchor, description } = handle.props
    const { first_name, id, last_name, life } = anchor
    return (
      <p mix={titleStyle}>
        osoby{" "}
        <a href={routes.persons.show.href({ personId: id })}>
          {writePersonName(first_name, last_name)}
        </a>
        {description !== undefined && ` (${description})`} ·{" "}
        <PersonYears life={life} />
      </p>
    )
  }
}