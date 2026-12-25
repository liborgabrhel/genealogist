const CONTROLS = "a, button, input, label, select, textarea"

/**
 * Lets a press end a running transition and do what it was meant to. Until the transition is over
 * the browser takes the whole page for a picture, so the press lands on `<html>`, and so does its
 * click.
 *
 * @returns Stops waiting for a press.
 */
export function handOnPress(transition: ViewTransition): () => void {
  const controller = new AbortController()
  window.addEventListener(
    "pointerdown",
    (press) => {
      transition.skipTransition()
      if (press.target === document.documentElement) {
        window.addEventListener("click", handOnClick, {
          capture: true,
          once: true,
        })
      }
    },
    { capture: true, signal: controller.signal }
  )
  return () => controller.abort()
}

function handOnClick(click: MouseEvent): void {
  if (click.target !== document.documentElement) return

  const element = document.elementFromPoint(click.clientX, click.clientY)
  // A press on the `<dialog>` itself is one beside what it holds, which closes it.
  if (element instanceof HTMLDialogElement) {
    element.dispatchEvent(new MouseEvent("click", click))
    return
  }
  const control = element?.closest<HTMLElement>(CONTROLS)
  // What the browser does on a press; a click made by a script leaves it out.
  control?.focus({ preventScroll: true })
  // Made from the first one, so that Ctrl and Cmd still open a link in another tab.
  control?.dispatchEvent(new MouseEvent("click", click))
  // A list that is always open, one of several choices, takes only the focus.
  if (control instanceof HTMLSelectElement && !control.disabled) {
    control.showPicker?.()
  }
}