import { css, type Handle } from "remix/component"

import { type PersonRow } from "../../data/tables.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { hiddenTextStyle } from "../public/hidden-text-style.ts"
import { PersonAvatar } from "../public/person-avatar/component.tsx"

type Props = {
  /** What stands for the first name nobody knows, _otec osoby Alois Malý_ (12p). */
  description?: string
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
  "@container (width >= 960px)": { alignItems: "center" },
})

/* Beside each other in a stacked row, below each other in a column (12n, 12k). */
const TEXTS = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: "0 var(--space-2)",
  "@container (width >= 960px)": {
    flexDirection: "column",
    flexWrap: "nowrap",
    alignItems: "stretch",
  },
} as const

const namesStyle = css({
  ...TEXTS,
  minWidth: 0,
  paddingBlock: "3px",
  overflowWrap: "anywhere",
  "@container (width >= 960px)": {
    ...TEXTS["@container (width >= 960px)"],
    paddingBlock: 0,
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
  "&[data-is-described]": TEXTS,
})

const detailStyle = css({
  minWidth: 0,
  color: "var(--text-muted)",
  font: "var(--type-detail)",
})

/** A person as one tells them in a list: the avatar, the name and the name at birth (02d, 12k). */
export function PersonName(handle: Handle<Props>) {
  return () => {
    const { description, href, isLiving, person } = handle.props
    const { opensDialog = false } = handle.props
    const { birth_last_name, first_name, gender, last_name } = person
    const isDescribed = description === undefined ? undefined : ""
    // The description is in the link too, so two people of one last name have links that differ (12p).
    const name = (
      <>
        {writePersonName(first_name, last_name)}
        {description !== undefined && (
          <>
            <span mix={hiddenTextStyle}>, </span>
            <span mix={detailStyle}>{description}</span>
          </>
        )}
      </>
    )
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
            <span data-is-described={isDescribed} mix={nameStyle}>
              {name}
            </span>
          ) : (
            <a
              data-is-described={isDescribed}
              data-rmx-reset-scroll={opensDialog ? "manual" : undefined}
              href={href}
              mix={nameStyle}
            >
              {name}
            </a>
          )}
          {birth_last_name !== null && (
            <span mix={detailStyle}>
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