import { css, type Handle } from "remix/component"

import { type Relative } from "../../data/relationships.server.ts"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { PersonAvatar } from "../../ui/public/person-avatar/component.tsx"
import { writePersonName } from "../../utils/public/person-name.ts"
import { nameRelationship } from "../../utils/public/relationship-words.ts"
import { PersonYears } from "./person-years.tsx"
import { WrittenSiblingTag } from "./written-sibling-tag.tsx"
import { judgeWrittenSibling } from "./written-sibling.ts"

type Props = {
  /** Where the link leads, said to a screen reader, when it is not the page of the relative. */
  destination?: string
  href: string
  relative: Relative
}

const rowStyle = css({
  position: "relative",
  display: "flex",
  alignItems: "flex-start",
  gap: "10px",
  padding: "3px var(--space-2)",
  borderRadius: "var(--radius-row)",
  "&:has(a:hover)": { backgroundColor: "var(--bg-inset)" },
  "&:has(a:focus-visible)": {
    outline: "3px solid var(--focus-ring)",
    outlineOffset: "-3px",
  },
  "& > :first-child": { marginTop: "7px" },
  "& > div": { minWidth: 0, overflowWrap: "anywhere" },
  "& > div > div": {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: "0 var(--space-2)",
    "& > a": { minWidth: 0 },
  },
  "& a": {
    color: "var(--text-primary)",
    font: "var(--type-name)",
    textDecoration: "none",
    textUnderlineOffset: "3px",
    "&:hover": { textDecoration: "underline" },
    "&:focus-visible": { outline: "none" },
    "&::after": { content: '""', position: "absolute", inset: 0 },
  },
})

/** A relative in a `RelativeGroup`: who they are to the person, and their years (13f, 11n). */
export function RelativeRow(handle: Handle<Props>) {
  return () => {
    const { destination, href, relative } = handle.props
    const { first_name, gender, id, last_name, life, type } = relative
    const verdict = judgeWrittenSibling(relative)
    return (
      <li data-pressable="" data-rmx-key={id} mix={rowStyle}>
        <PersonAvatar
          firstName={first_name}
          gender={gender}
          isLiving={life.state.kind === "living"}
          isOutlined
          lastName={last_name}
        />
        <div>
          <div>
            <a href={href}>
              {writePersonName(first_name, last_name)}
              {destination !== undefined && (
                <span mix={hiddenTextStyle}>, {destination}</span>
              )}
            </a>
            {verdict !== undefined && <WrittenSiblingTag verdict={verdict} />}
          </div>
          <p>
            {nameRelationship(type, gender)} · <PersonYears life={life} />
          </p>
        </div>
      </li>
    )
  }
}