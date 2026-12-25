import { css, type Handle } from "remix/component"

import { type Gender } from "../../data/genders.ts"
import { writeInitials } from "./initials.ts"

type Props = {
  firstName: string | null
  gender: Gender | null
  isLiving: boolean
  lastName: string
}

const NAMES = {
  male: "Muž",
  female: "Žena",
  unstated: "Pohlaví neuvedeno",
}

const avatarStyle = css({
  display: "inline-flex",
  flex: "none",
  alignItems: "center",
  justifyContent: "center",
  width: "30px",
  height: "30px",
  backgroundColor: "var(--bg-subtle)",
  color: "var(--text-secondary)",
  font: "var(--type-initials)",
  '&[data-gender="male"]': { borderRadius: "var(--radius-node-man)" },
  '&[data-gender="female"]': { borderRadius: "var(--radius-round)" },
  '&[data-gender="unstated"]': { borderRadius: "var(--radius-node-man) 50%" },
  "&[data-is-living]": {
    backgroundColor: "var(--success-subtle)",
    color: "var(--success-text)",
  },
})

/** The initials of a person. The shape says the sex as in the tree, and green a living one (02d). */
export function PersonAvatar(handle: Handle<Props>) {
  return () => {
    const { firstName, gender, isLiving, lastName } = handle.props
    const shape = gender ?? "unstated"
    return (
      <span
        aria-label={NAMES[shape]}
        data-gender={shape}
        data-is-living={isLiving ? "" : undefined}
        mix={avatarStyle}
        role="img"
      >
        {writeInitials(firstName, lastName)}
      </span>
    )
  }
}