/** How many of the persons in the archive are in the tree, _18 z 248 osob_ (11x). */
export function writePeopleCount(count: number, total: number): string {
  // As it is read: _ze dvou_, _ze tří_ and _ze čtyř_.
  const preposition = total >= 2 && total <= 4 ? "ze" : "z"
  return `${count} ${preposition} ${total} ${total === 1 ? "osoby" : "osob"}`
}