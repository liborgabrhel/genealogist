const SIDES = { ancestors: "Předci", descendants: "Potomci" }

/** The name of one side of the range, _Předci_. */
export const nameSide = (side: keyof typeof SIDES): string => SIDES[side]

/** It is a limit: the archive may not go that far. */
export const writeRangeLimit = (
  side: keyof typeof SIDES,
  generations: number
): string => `${SIDES[side]}, nejvýš ${generations} generace`