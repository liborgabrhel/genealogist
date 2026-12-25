/** The two ends of an id, enough to tell it from another. */
export function shortenId(id: string): string {
  return id.length > 10 ? `${id.slice(0, 4)}…${id.slice(-3)}` : id
}