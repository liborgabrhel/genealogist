/** A page to go to, or what was left out between two of them. */
export type PageSlot =
  /** `isSpare` leaves in a narrow place. */
  | { kind: "page"; page: number; isSpare: boolean }
  /** `isNarrow` stands only in a narrow place, for the spare pages that left. */
  | { kind: "gap"; isNarrow: boolean }

/** Up to so many pages show all, and with more there are always so many slots. */
const SLOT_COUNT = 7

/**
 * The first page, the last, and the current one with its neighbours. The number of slots does not
 * change on the way through the pages, so the buttons stand still under the pointer (02g).
 */
export function findPageSlots(page: number, pageCount: number): PageSlot[] {
  const inner = findInnerPages(page, pageCount)
  const slots: PageSlot[] = [toPage(1)]
  if (page > 2) slots.push({ kind: "gap", isNarrow: inner[0] === 2 })
  for (const innerPage of inner) {
    slots.push(toPage(innerPage, innerPage !== page))
  }
  if (page < pageCount - 1) {
    slots.push({ kind: "gap", isNarrow: inner.at(-1) === pageCount - 1 })
  }
  if (pageCount > 1) slots.push(toPage(pageCount))
  return slots
}

/** The pages between the first and the last that a wide place shows. */
function findInnerPages(page: number, pageCount: number): number[] {
  const last = pageCount - 1
  if (pageCount <= SLOT_COUNT) return range(2, last)
  if (page <= 4) return range(2, 5)
  if (page >= pageCount - 3) return range(pageCount - 4, last)
  return range(page - 1, page + 1)
}

function range(first: number, last: number): number[] {
  return Array.from(
    { length: Math.max(0, last - first + 1) },
    (_, index) => first + index
  )
}

function toPage(page: number, isSpare = false): PageSlot {
  return { kind: "page", page, isSpare }
}