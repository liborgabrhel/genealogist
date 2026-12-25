import { css, type Handle } from "remix/component"

import { type PersonRow } from "../../data/tables.ts"
import { writePersonName } from "../../utils/person-name.ts"
import { PersonAvatar } from "../person-avatar/component.tsx"
import { hiddenTextStyle } from "../public/hidden-text-style.ts"

type Props = {
  /** Where the name leads. In an element with `data-pressable` all of that is pressed for it. */
  href?: string
  isLiving: boolean
  /** What it leads to is a dialog over this page, which stays where it is. */
  opensDialog?: boolean
  person: Pick<
    PersonRow,
    "birth_last_name" | "first_name" | "gender" | "last_name"
  >
}

const personStyle = css({
  display: "flex",
  alignItems: "flex-start",
  gap: "10px",
  minWidth: 0,
  color: "var(--text-primary)",
  "@container (width >= 720px)": { alignItems: "center" },
})

/* Beside each other in a stacked row, below each other in a column (12n, 12k). */
const namesStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: "0 var(--space-2)",
  minWidth: 0,
  padding: "3px 0",
  overflowWrap: "anywhere",
  "@container (width >= 720px)": {
    flexDirection: "column",
    flexWrap: "nowrap",
    alignItems: "stretch",
    padding: 0,
  },
})

const nameStyle = css({
  minWidth: 0,
  color: "inherit",
  font: "var(--type-name)",
  textDecoration: "none",
  textUnderlineOffset: "3px",
  "&:any-link:hover": { textDecoration: "underline" },
  "[data-pressable] &:any-link": {
    "&::after": { content: '""', position: "absolute", inset: 0 },
    "&:focus-visible": { outline: "none" },
  },
})

const birthNameStyle = css({
  minWidth: 0,
  color: "var(--text-muted)",
  font: "var(--type-detail)",
})

/** A person as one tells them in a list: the avatar, the name and the name at birth (02d, 12k). */
export function PersonName(handle: Handle<Props>) {
  return () => {
    const { href, isLiving, opensDialog = false, person } = handle.props
    const { birth_last_name, first_name, gender, last_name } = person
    const name = writePersonName(first_name, last_name)
    return (
      <div mix={personStyle}>
        <PersonAvatar
          firstName={first_name}
          gender={gender}
          isLiving={isLiving}
          lastName={last_name}
        />
        <div mix={namesStyle}>
          {href === undefined ? (
            <span mix={nameStyle}>{name}</span>
          ) : (
            <a
              data-rmx-reset-scroll={opensDialog ? "manual" : undefined}
              href={href}
              mix={nameStyle}
            >
              {name}
            </a>
          )}
          {birth_last_name !== null && (
            <span mix={birthNameStyle}>
              <span aria-hidden="true">roz.</span>
              <span mix={hiddenTextStyle}>rodné příjmení</span>{" "}
              {birth_last_name}
            </span>
          )}
        </div>
      </div>
    )
  }
}