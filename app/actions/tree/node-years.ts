import { type PersonLife } from "../../data/person-lives.server.ts"
import {
  type LifeYears,
  writeLifeYears,
} from "../../utils/public/life-years.ts"

/** What fits on one line of a node beside the sign of the sex (11f). */
const LINE_LENGTH = 17

/**
 * The years of a person in the tree. The list of persons has a tag with the state beside them, a node has
 * no room for one, so the word is here (11f).
 */
export function writeNodeYears(life: PersonLife): LifeYears & {
  /** The years take two lines and leave the name one. */
  isLong: boolean
} {
  const years = writeLifeYears(life)
  const text = writeText(life, years.text)
  const isLiving = life.state.kind === "living"
  return {
    ...years,
    text,
    spoken: isLiving ? `žijící, ${years.spoken}` : years.spoken,
    isLong: text.length > LINE_LENGTH,
  }
}

function writeText({ birth, death, state }: PersonLife, years: string): string {
  if (state.kind === "living") {
    // Without the dash that leaves the end open.
    return `${years.replace(/\s?–$/, "")}\u00A0· žijící`
  }
  return birth === null && death === null ? "datum neznámé" : years
}