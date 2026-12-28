/** The option an arrow leads to in a menu. After the last one comes the first again. */
export function moveActive(
  active: number | undefined,
  step: 1 | -1,
  count: number
): number | undefined {
  if (count === 0) return undefined
  if (active === undefined) return step === 1 ? 0 : count - 1
  return (active + step + count) % count
}