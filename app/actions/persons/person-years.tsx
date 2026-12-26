import { css, type Handle } from "remix/component"

import { type PersonLife } from "../../data/person-lives.server.ts"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { writeLifeYears } from "../../utils/public/life-years.ts"

const yearsStyle = css({
  fontVariantNumeric: "tabular-nums",
  "&[data-is-incomplete]": { color: "var(--warning-strong)" },
})

/** The years of a life, for the eye and for a screen reader (12l). */
export function PersonYears(handle: Handle<{ life: PersonLife }>) {
  return () => {
    const { isIncomplete, spoken, text } = writeLifeYears(handle.props.life)
    return (
      <span data-is-incomplete={isIncomplete ? "" : undefined} mix={yearsStyle}>
        <span aria-hidden="true">{text}</span>
        <span mix={hiddenTextStyle}>{spoken}</span>
      </span>
    )
  }
}