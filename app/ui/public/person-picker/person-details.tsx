import { css, type Handle } from "remix/component"

import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import { writePersonName } from "../../../utils/public/person-name.ts"
import { hiddenTextStyle } from "../hidden-text-style.ts"
import { PersonAvatar } from "../person-avatar/component.tsx"
import { writeBirthPlace, writeChildren } from "./describe-person.ts"

const personStyle = css({
  display: "flex",
  flex: 1,
  alignItems: "flex-start",
  gap: "10px",
  minWidth: 0,
  overflowWrap: "anywhere",
  "& > :first-child": { display: "flex", marginTop: "7px" },
  "& > :last-child": { minWidth: 0 },
})

const namesStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: "0 var(--space-2)",
  "& > *": { minWidth: 0 },
  "& > :first-child": { font: "var(--type-name)" },
  "& > :not(:first-child)": {
    color: "var(--text-muted)",
    font: "var(--type-detail)",
  },
  '[aria-selected][data-is-active=""] & > :not(:first-child)': {
    color: "var(--text-secondary)",
  },
})

const lineStyle = css({
  color: "var(--text-secondary)",
  font: "var(--type-hint)",
  fontVariantNumeric: "tabular-nums",
  "& [data-is-incomplete]": { color: "var(--warning-strong)" },
})

/**
 * A person who has to be told from a namesake: the name, under it the years, the place of birth and the
 * children (12t). Nothing is cut off, because the end may be the only thing that differs.
 */
export function PersonDetails(handle: Handle<{ person: PersonChoice }>) {
  return () => {
    const { person } = handle.props
    const { birthLastName, firstName, gender, isLiving, lastName } = person
    const { role, years } = person
    const children = writeChildren(person)
    return (
      <span mix={personStyle}>
        {/* A reader begins with the name, by which the row is known. */}
        <span aria-hidden="true">
          <PersonAvatar
            firstName={firstName}
            gender={gender}
            isLiving={isLiving}
            isOutlined
            lastName={lastName}
          />
        </span>
        <span>
          <span mix={namesStyle}>
            <span>{writePersonName(firstName, lastName)}</span>
            {role !== null && <span>{role}</span>}
            {birthLastName !== null && (
              <span>
                <span aria-hidden="true">roz.</span>
                <span mix={hiddenTextStyle}>rodné příjmení</span>{" "}
                {birthLastName}
              </span>
            )}
          </span>
          <span mix={lineStyle}>
            <span data-is-incomplete={years.isIncomplete ? "" : undefined}>
              <span aria-hidden="true">{years.text}</span>
              <span mix={hiddenTextStyle}>{years.spoken}</span>
            </span>
            {` · ${writeBirthPlace(person)}`}
            {children !== null && ` · ${children}`}
          </span>
        </span>
      </span>
    )
  }
}