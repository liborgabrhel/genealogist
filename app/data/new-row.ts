import { createId } from "@paralleldrive/cuid2"

/** What every new row carries: its CUID and the UTC instant it was written. */
export function newRow() {
  const now = new Date().toISOString()
  return { id: createId(), created_at: now, updated_at: now }
}