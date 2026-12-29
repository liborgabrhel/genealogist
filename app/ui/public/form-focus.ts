/**
 * What to read before the form is sent again. Without it the field to correct first, or in a group the
 * option that holds, or the first one. When the form is refused as a whole, it is the field the browser
 * would stop at, which the server has emptied. One that is not in sight says so by its `invalid`, and
 * whoever has hidden it knows where to go instead.
 */
export function focusInvalid(form: HTMLFormElement) {
  const notice = form.querySelector<HTMLElement>("[data-form-notice]")
  if (notice !== null) {
    notice.focus()
    return
  }
  const invalid =
    form.querySelector<HTMLElement>('[aria-invalid="true"]') ??
    form.querySelector<HTMLInputElement>("input:invalid")
  if (invalid === null) {
    // The form came back with something else to fill in. A question has only a title to start from, and
    // when it is refused, the focus stays on the button that asks again.
    form.querySelector<HTMLElement>("input[autofocus]")?.focus()
    return
  }
  if (invalid instanceof HTMLInputElement && invalid.closest("[hidden]")) {
    invalid.checkValidity()
    return
  }
  unfold(invalid)
  const option = invalid.matches('[role="radiogroup"]')
    ? (invalid.querySelector<HTMLElement>("input:checked") ??
      invalid.querySelector("input"))
    : null
  const field = option ?? invalid
  field.focus()
}

/**
 * Where the next record starts in a form that stays open after a save (15f). By touch it is the title,
 * because a field would bring out the keyboard over what was saved.
 *
 * @param fieldName The field, unless it is the one with `autofocus`.
 */
export function focusNextEntry(
  title: HTMLElement,
  form: HTMLFormElement,
  fieldName?: string
) {
  if (!matchMedia("(pointer: coarse)").matches) {
    form
      .querySelector<HTMLElement>(
        fieldName === undefined
          ? "input[autofocus]"
          : `input[name="${fieldName}"]`
      )
      ?.focus()
    return
  }
  title.tabIndex = -1
  title.focus()
}

/** Opens the folded part of the form that a field is in. */
export function unfold(field: EventTarget | null) {
  const details = field instanceof Element ? field.closest("details") : null
  if (details !== null) details.open = true
}