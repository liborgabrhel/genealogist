import { css, type Handle } from "remix/component"

import { writeInitials } from "./initials.ts"

type Props = {
  firstName: string | null
  gender: "male" | "female" | null
  /** Draws the shape on a fill that is close to its own. */
  isOutlined?: boolean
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
  // Whom the tree is around (11b).
  "[data-is-anchor] &": {
    backgroundColor: "var(--accent-subtle)",
    color: "var(--accent-text)",
  },
  "&&[data-is-living]": {
    backgroundColor: "var(--success-subtle)",
    color: "var(--success-text)",
  },
  "&[data-is-outlined]": { boxShadow: "inset 0 0 0 1px var(--text-faint)" },
})

/** The initials of a person. The shape says the sex as in the tree, and green a living one (02d). */
export function PersonAvatar(handle: Handle<Props>) {
  return () => {
    const { firstName, gender, isLiving, isOutlined, lastName } = handle.props
    const shape = gender ?? "unstated"
    return (
      <span
        aria-label={NAMES[shape]}
        data-gender={shape}
        data-is-living={isLiving ? "" : undefined}
        data-is-outlined={isOutlined ? "" : undefined}
        mix={avatarStyle}
        role="img"
      >
        {writeInitials(firstName, lastName)}
      </span>
    )
  }
}