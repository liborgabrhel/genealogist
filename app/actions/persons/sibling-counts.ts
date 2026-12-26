import { writeCount } from "../../utils/public/count-text.ts"
import {
  SIBLING_KINDS,
  type SiblingKind,
} from "../../utils/public/relationship-types.ts"

type Forms = [one: string, few: string, many: string]

/** With the noun, and without it after a kind that has said it. */
type KindForms = Record<SiblingKind, { full: Forms; short: Forms }>

const COUNTED: KindForms = {
  sibling: {
    full: ["sourozenec", "sourozenci", "sourozenců"],
    short: ["sourozenec", "sourozenci", "sourozenců"],
  },
  "half-sibling": {
    full: [
      "polorodý sourozenec",
      "polorodí sourozenci",
      "polorodých sourozenců",
    ],
    short: ["polorodý", "polorodí", "polorodých"],
  },
  "step-sibling": {
    full: [
      "nevlastní sourozenec",
      "nevlastní sourozenci",
      "nevlastních sourozenců",
    ],
    short: ["nevlastní", "nevlastní", "nevlastních"],
  },
}

const GAINED: KindForms = {
  sibling: {
    full: ["dalšího sourozence", "další sourozence", "dalších sourozenců"],
    short: ["dalšího sourozence", "další sourozence", "dalších sourozenců"],
  },
  "half-sibling": {
    full: [
      "polorodého sourozence",
      "polorodé sourozence",
      "polorodých sourozenců",
    ],
    short: ["polorodého", "polorodé", "polorodých"],
  },
  "step-sibling": {
    full: [
      "nevlastního sourozence",
      "nevlastní sourozence",
      "nevlastních sourozenců",
    ],
    short: ["nevlastního", "nevlastní", "nevlastních"],
  },
}

const LIST_FORMAT = new Intl.ListFormat("cs", { type: "conjunction" })

/** _2 sourozenci, 1 polorodý a 2 nevlastní_, each kind of which there is somebody (14s). */
export const countSiblings = (siblings: { type: SiblingKind }[]): string =>
  writeKinds(COUNTED, (kind) => siblings.filter(({ type }) => type === kind))

/** The same as what the archive has found out, _2 další sourozence a 1 polorodého_ (14m). */
export const countGainedSiblings = (
  siblings: Record<SiblingKind, string[]>
): string => writeKinds(GAINED, (kind) => siblings[kind])

/** One of them without the number, _nevlastního sourozence_. */
export const nameGainedSibling = (kind: SiblingKind): string =>
  GAINED[kind].full[0]

function writeKinds(
  forms: KindForms,
  listKind: (kind: SiblingKind) => unknown[]
): string {
  const counts = SIBLING_KINDS.map((kind) => ({
    count: listKind(kind).length,
    kind,
  })).filter(({ count }) => count > 0)
  return LIST_FORMAT.format(
    counts.map(({ count, kind }, index) =>
      writeCount(count, forms[kind][index === 0 ? "full" : "short"])
    )
  )
}