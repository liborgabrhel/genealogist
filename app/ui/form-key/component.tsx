import { createId } from "@paralleldrive/cuid2"

import { getContext } from "remix/middleware/async-context"

import { getMessage } from "../../middleware/take-message.ts"
import { FORM_KEY } from "../../utils/form-key.ts"
import { toAddress } from "../../utils/message.ts"

/**
 * The key of one drawing of a form, by which `answerFormOnce()` knows the form when it comes twice
 * (log 0013).
 *
 * A page can be drawn again under a form that is still being saved, by a change of the theme for
 * example, and the form then keeps the key it was sent with. The page a save leads to is told by the
 * message left for it: a form that stays open there is a new one.
 */
export function FormKey() {
  const key = createId()
  const isAfterSave = getMessage()?.page === toAddress(getContext().url)

  return () => (
    <input
      type="hidden"
      name={FORM_KEY}
      value={key}
      data-rmx-preserve-attrs={isAfterSave ? undefined : "value"}
    />
  )
}