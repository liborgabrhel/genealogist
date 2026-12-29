/**
 * Keeps the caret in the field a question has taken the focus from: Chrome gives the focus back without it,
 * and typing would do nothing.
 *
 * @returns Reads the last field with the focus.
 */
export function keepSelection(
  form: HTMLFormElement,
  question: HTMLDialogElement | undefined,
  signal: AbortSignal
): () => EventTarget | null {
  let lastField: EventTarget | null = null
  let lastSelection: [number, number] | null = null
  form.addEventListener(
    "focusin",
    ({ target }) => {
      lastField = target
    },
    { signal }
  )
  form.addEventListener(
    "focusout",
    ({ target }) => {
      lastSelection = readSelection(target)
    },
    { signal }
  )
  question?.addEventListener(
    "close",
    () => {
      const field = document.activeElement
      if (field === lastField && isText(field) && lastSelection) {
        field.setSelectionRange(...lastSelection)
      }
    },
    { signal }
  )
  return () => lastField
}

type TextField = HTMLInputElement | HTMLTextAreaElement

const isText = (field: EventTarget | null): field is TextField =>
  field instanceof HTMLTextAreaElement ||
  (field instanceof HTMLInputElement && field.type === "text")

function readSelection(field: EventTarget | null): [number, number] | null {
  if (!isText(field)) return null
  return [field.selectionStart ?? 0, field.selectionEnd ?? 0]
}