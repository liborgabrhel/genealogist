export type Block = {
  width: number
  /** Where its middle would stand if it were alone. */
  wanted: number
}

/**
 * Places blocks beside each other in the order they come, each as near to where it wants to be as the
 * others allow, and returns their middles.
 *
 * Without the room that those before a block take, the middles only must not decrease, so whoever would
 * step back shares the average with the one before (the pool-adjacent-violators algorithm).
 */
export function spreadBlocks(blocks: Block[], gap: number): number[] {
  const taken: number[] = []
  const pools: { count: number; sum: number }[] = []
  for (const [index, { wanted, width }] of blocks.entries()) {
    const previous = blocks[index - 1]
    const before =
      previous === undefined
        ? 0
        : taken[index - 1]! + (previous.width + width) / 2 + gap
    taken.push(before)

    let pool = { count: 1, sum: wanted - before }
    for (
      let last = pools.at(-1);
      last !== undefined && last.sum / last.count > pool.sum / pool.count;
      last = pools.at(-1)
    ) {
      pools.pop()
      pool = { count: last.count + pool.count, sum: last.sum + pool.sum }
    }
    pools.push(pool)
  }
  return pools
    .flatMap(({ count, sum }) => Array<number>(count).fill(sum / count))
    .map((middle, index) => Math.round(middle + taken[index]!))
}