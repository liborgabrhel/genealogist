import {
  clientEntry,
  type Handle,
  type NavigationEvent,
  ref,
} from "remix/component"

import { canChangeInPlace } from "../changes-in-place.ts"

type Props = {
  /** What the address says each control of the form holds, by its name. */
  values: Record<string, string>
}

type Control = HTMLInputElement | HTMLSelectElement

/**
 * Stands in a form that narrows a page down by its address, and sends it as soon as something is chosen. What
 * is written waits for Enter or the button, because after each letter the page would change.
 *
 * A page that changes in place leaves in the controls what somebody has put there, so after every change this
 * writes what the address says, except for what is written while the page is on its way. A link marked
 * `data-filter-focus` clears a part of the filter and is gone with it: the focus goes to the control it names.
 */
export const LiveFilter = clientEntry(
  import.meta.url,
  function LiveFilter(handle: Handle<Props>) {
    function follow(anchor: HTMLElement, signal: AbortSignal) {
      const form = anchor.closest("form")
      if (form === null) return
      let latest: Promise<AbortSignal> | null = null
      let isWrittenSince = false

      const isText = (control: Control) =>
        control instanceof HTMLInputElement && control.type === "text"

      const findControl = (name: string) =>
        form.querySelector<Control>(`[name="${CSS.escape(name)}"]`)

      function sendChoice({ target }: Event) {
        if (isText(target as Control) || !canChangeInPlace()) return
        form!.requestSubmit()
      }

      function writeValues() {
        for (const [name, value] of Object.entries(handle.props.values)) {
          const control = findControl(name)
          if (control === null) continue
          if (
            control instanceof HTMLInputElement &&
            control.type === "checkbox"
          ) {
            control.checked = control.value === value
          } else if (!isText(control) || !isWrittenSince) {
            control.value = value
          }
        }
      }

      async function followPage(event: Event) {
        const { element, finished } = event as NavigationEvent
        const focused = document.activeElement
        latest = finished
        isWrittenSince = false
        const isShown = await finished.then(
          ({ aborted }) => !aborted,
          // The page says what went wrong, and the filter stays as it was.
          () => false
        )
        if (signal.aborted || latest !== finished || !isShown) return
        writeValues()
        // Whoever has gone on meanwhile keeps the focus where they are.
        const { activeElement, body } = document
        if (activeElement !== focused && activeElement !== body) return
        const link = element?.closest<HTMLElement>("[data-filter-focus]")
        if (link) findControl(link.dataset.filterFocus!)?.focus()
        if (element === form && !isWrittenSince) {
          form!.querySelector<Control>('[aria-invalid="true"]')?.focus()
        }
      }

      form.addEventListener("change", sendChoice, { signal })
      form.addEventListener("input", () => (isWrittenSince = true), { signal })
      form.addEventListener(
        "formdata",
        ({ formData }) => {
          // What narrows nothing down is no parameter in the address.
          const empty = [...formData].filter(
            ([, value]) => typeof value === "string" && value.trim() === ""
          )
          for (const [name] of empty) formData.delete(name)
        },
        { signal }
      )
      window.addEventListener("rmx:navigation", followPage, { signal })
    }

    return () => <span hidden mix={ref(follow)} />
  }
)