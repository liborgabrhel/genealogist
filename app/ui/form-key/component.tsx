import { createId } from "@paralleldrive/cuid2"

import { getMessage } from "../../middleware/take-message.ts"
import { FORM_KEY } from "../../utils/form-key.ts"

/**
 * The key of one drawing of a form, by which `answerFormOnce()` knows the form when it comes twice
 * (log 0013).
 *
 * A page can be drawn again under a form that is still being saved, by a change of the theme for
 * example, and the form then keeps the key it was sent with. A page with a message is the one after a
 * save: a form that stays open on it is a new one.
 */
export function FormKey() {
  const key = createId()

  return () => (
    <input
      type="hidden"
      name={FORM_KEY}
      value={key}
      data-rmx-preserve-attrs={getMessage() === undefined ? "value" : undefined}
    />
  )
}