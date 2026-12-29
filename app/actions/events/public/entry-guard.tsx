import { clientEntry, type Handle, type NavigationEvent } from "remix/component"

import {
  focusInvalid,
  focusNextEntry,
  unfold,
} from "../../../ui/public/form-focus.ts"
import { guardLoss } from "../../../ui/public/guard-loss.ts"
import { hasChanges } from "../../../ui/public/has-changes.ts"
import { keepSelection } from "../../../ui/public/keep-selection.ts"
import { LossQuestion } from "../../../ui/public/loss-question/component.tsx"
import { keepsEntry } from "./keeps-entry.ts"

type Props = {
  /** The id of the event the form has saved last. */
  after?: string
  /** The id of the link that opens the form, which stays on the page. */
  openerId: string
  /** The field the writing starts in: the type is kept after a save. */
  start: "type" | "date"
}

/**
 * What the form of a new event beside the others cannot do in HTML (15w): it asks before what is typed is
 * lost, by a page that is drawn without the same form (log 0033), and sends the focus where the writing
 * goes on. The page beside it can change as it likes.
 */
export const EntryGuard = clientEntry(
  import.meta.url,
  function EntryGuard(handle: Handle<Props>) {
    /** What the person was about to do when the question came. */
    let leave = () => {}
    let isDiscarded = false

    function guard(question: HTMLDialogElement, signal: AbortSignal) {
      const section = question.closest<HTMLElement>("[data-form-beside]")!
      const form = section.querySelector("form")!
      const title = section.querySelector("h2")!
      const closeLink = section.querySelector<HTMLAnchorElement>(
        "[data-dialog-close]"
      )!
      const { openerId } = handle.props
      let isSending = false
      /** From the press on, because a browser may announce one save as two navigations. */
      let isSubmitted = false

      const isLosing = (address?: string) =>
        !isSending &&
        !isSubmitted &&
        !isDiscarded &&
        !(address !== undefined && keepsEntry(address, handle.props.after)) &&
        // The mark of a form that came back stays with what was written, whatever the page has changed since.
        form.isConnected &&
        (form.querySelector("[data-is-returned]") !== null || hasChanges(form))

      const focusStart = () => focusNextEntry(title, form, handle.props.start)

      /** Read once, or a page that is only drawn again would send the focus back here. */
      const takeAutofocus = () => {
        const field = form.querySelector("[autofocus]")
        field?.removeAttribute("autofocus")
        return field
      }

      const { activeElement } = document
      const isFree =
        activeElement === document.body || activeElement?.id === openerId
      const field = takeAutofocus()
      if (field !== null && (isFree || field === activeElement)) focusStart()

      keepSelection(form, question, signal)

      // A link to the form, and a dialog over the page that is closed.
      section.firstElementChild!.addEventListener("focus", focusStart, {
        signal,
      })
      document.addEventListener(
        "click",
        (event) => {
          const link =
            event.target instanceof Element ? event.target.closest("a") : null
          if (link === null) return
          // The page would come without what is said of the save.
          if (isSending) event.preventDefault()
          else if (link.id === openerId && !isForNewWindow(event)) {
            event.preventDefault()
            focusNextEntry(title, form, "type")
          }
        },
        { capture: true, signal }
      )

      // Nor by a form of the page, the filter or a button of a card: this one would stay filled in, and could
      // be saved a second time.
      document.addEventListener(
        "submit",
        (event) => {
          if (!isSending || event.target === form) return
          event.preventDefault()
          event.stopImmediatePropagation()
        },
        { capture: true, signal }
      )

      form.addEventListener(
        "input",
        () => {
          isDiscarded = false
          isSubmitted = false
        },
        { signal }
      )
      // The browser shows what is wrong only at a field that is drawn.
      form.addEventListener("invalid", ({ target }) => unfold(target), {
        capture: true,
        signal,
      })
      form.addEventListener(
        "submit",
        () => {
          isSubmitted = true
        },
        { signal }
      )
      form.addEventListener(
        "rmx:navigation",
        async (event) => {
          const { element, finished } = event as NavigationEvent
          if (element !== form) return
          isSending = true
          try {
            await finished
          } catch {
            // The page says what went wrong; here only the wait ends.
          }
          isSending = false
          isSubmitted = false
          if (signal.aborted) return
          showStart(section)
          if (form.querySelector("[data-is-returned]") !== null) {
            focusInvalid(form)
            return
          }
          takeAutofocus()
          focusStart()
        },
        { signal }
      )

      guardLoss(
        {
          ask(next) {
            leave = next
            question.close()
            question.showModal()
          },
          findCloseLink: () => closeLink,
          isLosing,
        },
        signal
      )

      signal.addEventListener("abort", () => {
        setTimeout(() => {
          // The page that comes may have a focus of its own.
          if (document.activeElement !== document.body) return
          document.getElementById(openerId)?.focus({ preventScroll: true })
        })
      })
    }

    return () => (
      <LossQuestion
        heading="Zahodit rozepsanou událost?"
        notice="Rozepsaná událost se neuloží."
        onDiscard={() => {
          isDiscarded = true
          leave()
        }}
        onNode={guard}
      />
    )
  }
)

const isForNewWindow = ({ altKey, ctrlKey, metaKey, shiftKey }: MouseEvent) =>
  altKey || ctrlKey || metaKey || shiftKey

/** What was saved or refused is said at the top, in the form that scrolls by itself or on the page. */
function showStart(section: HTMLElement) {
  section.scrollTop = 0
  if (getComputedStyle(section).position !== "sticky") {
    section.scrollIntoView({ block: "start" })
  }
}