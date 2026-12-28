import { type Handle } from "remix/component"

import { MissingFact } from "./missing-fact.tsx"
import { presetRole } from "./relationship-preset.ts"

type Props = {
  /** How many parents the archive knows, fewer than two. */
  count: number
  /** The form of a new relationship to the person. */
  href: string
}

/** Says that a parent is missing, and leads to where one is added (13f). */
export function MissingParents(handle: Handle<Props>) {
  return () => {
    const { count, href } = handle.props
    return (
      <MissingFact href={presetRole(href, "parent")} outcome="přidat rodiče">
        {count === 0 ? "rodiče neuvedeni" : "další rodič neuveden"}
      </MissingFact>
    )
  }
}