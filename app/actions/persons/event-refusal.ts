import { type FieldErrors } from "../../utils/form-values.ts"

type Refused =
  | { kind: "invalid"; errors: FieldErrors }
  | { kind: "missing-person" }
  | { kind: "refused"; reason: string }

/** What the form of an event says of a save that did not go through. */
export function describeEventRefusal(outcome: Refused): FieldErrors {
  if (outcome.kind === "invalid") return outcome.errors
  if (outcome.kind === "refused") return { "": [outcome.reason] }
  return {
    "": [
      "Událost se neuložila. Ve výběru byl někdo, kdo už v archivu není. Zkontroluj výběr a ulož událost znovu.",
    ],
  }
}