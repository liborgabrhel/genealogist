import {
  clientEntry,
  type Handle,
  type NavigationEvent,
  ref,
} from "remix/component"

import { focusInvalid, focusNextEntry, unfold } from "../form-focus.ts"
import { guardLoss } from "../guard-loss.ts"
import { hasChanges } from "../has-changes.ts"
import { keepSelection } from "../keep-selection.ts"
import { LossQuestion } from "../loss-question/component.tsx"
import { recallOpener } from "../pressed-link.ts"
import { findOpener } from "./find-opener.ts"

type Props = {
  isUnsaved: boolean
  /** What would not be saved, a whole sentence. Without it there is nothing to lose, and no question. */
  lossNotice?: string
  /** What gets the focus when the link the dialog was opened by is gone, before the title of the page. */
  nextFocusId?: string | string[]
}

/**
 * What a `Dialog` that is a page cannot do in HTML: it keeps the keyboard inside, takes Escape and a
 * press beside it for the way out, and asks before a change is lost (12h). Every way out is the link
 * that closes the dialog, so there is one place that asks: the navigation (log 0009).
 */
export const DialogGuard = clientEntry(
  import.meta.url,
  function DialogGuard(handle: Handle<Props>) {
    let question: HTMLDialogElement | undefined
    /** What the person was about to do when the question came. */
    let leave = () => {}
    let isDiscarded = false

    function guard(dialog: HTMLDialogElement, signal: AbortSignal) {
      const form = dialog.querySelector("form")!
      const closeLink = dialog.querySelector<HTMLAnchorElement>(
        "[data-dialog-close]"
      )!
      const { pathname } = location
      const pressed = recallOpener(pathname)
      let isSending = false
      /** From the press on, because a browser may announce one save as two navigations. */
      let isSubmitted = false
      let isPressedInside = false

      const isLosing = () =>
        !isSending &&
        !isSubmitted &&
        !isDiscarded &&
        // The answer to a save may come without the form, and nothing of it is left to lose.
        (handle.props.isUnsaved || (form.isConnected && hasChanges(form)))

      // The dialog came open, which only draws it. Somebody may be writing in it already.
      const focused = document.activeElement
      dialog.close()
      dialog.showModal()
      if (focused instanceof HTMLElement && dialog.contains(focused)) {
        focused.focus()
      }
      // A question that is answered already is passed over (14e). By touch it is not, because a field would
      // bring out the keyboard, over the menu and over whom the dialog is about. The server cannot tell.
      if (
        document.activeElement?.matches("[autofocus]") &&
        !matchMedia("(pointer: coarse)").matches
      ) {
        form.querySelector<HTMLElement>("[data-first-question]")?.focus()
      }

      // For a dialog the browser has closed by itself.
      const readLastField = keepSelection(form, question, signal)

      dialog.addEventListener(
        "cancel",
        (event) => {
          if (event.target !== dialog) return
          if (!event.cancelable) return
          event.preventDefault()
          closeLink.click()
        },
        { signal }
      )
      // A browser lets nobody refuse Escape twice in a row, and the address would stay without the
      // form. The way out comes after it, so that its question lies on top.
      dialog.addEventListener(
        "close",
        (event) => {
          if (event.target !== dialog || dialog.open) return
          if (!dialog.isConnected) return
          dialog.showModal()
          const lastField = readLastField()
          if (lastField instanceof HTMLElement) lastField.focus()
          closeLink.click()
        },
        { signal }
      )

      // A selection of text can end beside it too. A press that ended a fade is not seen here.
      dialog.addEventListener(
        "pointerdown",
        ({ target }) => {
          isPressedInside = target !== dialog
        },
        { signal }
      )
      dialog.addEventListener(
        "click",
        (event) => {
          if (event.target === dialog && !isPressedInside) closeLink.click()
          // The person could save the same record again while it is being saved.
          const isLink =
            event.target instanceof Element &&
            event.target.closest("a") !== null
          if (isSending && isLink) event.preventDefault()
        },
        { signal }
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
          // What was refused is said at the top, and a dialog that scrolls as a whole may be at its end.
          dialog.scrollTop = 0
          if (form.querySelector("[data-saved-strip]") === null) {
            focusInvalid(form)
          } else focusNextEntry(dialog.querySelector("h2")!, form)
        },
        { signal }
      )

      if (question !== undefined) {
        const asked = question
        guardLoss(
          {
            ask(next) {
              leave = next
              asked.close()
              asked.showModal()
            },
            findCloseLink: () => closeLink,
            isLosing,
          },
          signal
        )
      }

      signal.addEventListener("abort", () => {
        setTimeout(() => {
          const opener = findOpener(pathname, pressed, handle.props.nextFocusId)
          if (opener === null) {
            // Under another dialog the page is the same one, and has to stay where it was.
            const title =
              document.querySelector<HTMLElement>("h1:not([inert] *)")
            if (title === null) return
            scrollTo(0, 0)
            title.focus({ preventScroll: true })
            return
          }
          // The page stays where it was; a form that is new here is still at its start.
          const isSeen = opener.closest("dialog") === null && isInWindow(opener)
          opener.focus({ preventScroll: isSeen })
        })
      })
    }

    /* Any element of the island will do, the dialog it stands in is what is guarded. */
    const guardParent = (node: Element, signal: AbortSignal) =>
      guard(node.parentElement!.closest("dialog")!, signal)

    return () => {
      const { lossNotice } = handle.props
      if (lossNotice === undefined) {
        return <span hidden mix={ref(guardParent)} />
      }
      return (
        <LossQuestion
          heading="Zavřít bez uložení?"
          notice={lossNotice}
          onDiscard={() => {
            isDiscarded = true
            leave()
          }}
          onNode={(node, signal) => {
            question = node
            guardParent(node, signal)
          }}
        />
      )
    }
  }
)

function isInWindow(element: Element): boolean {
  const { bottom, top } = element.getBoundingClientRect()
  return top >= 0 && bottom <= innerHeight
}