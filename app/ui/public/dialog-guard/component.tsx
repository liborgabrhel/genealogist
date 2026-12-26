import {
  clientEntry,
  css,
  type Handle,
  type NavigationEvent,
  on,
  ref,
} from "remix/component"

import { Button } from "../button/component.tsx"
import { readOpenerName, recallOpenerName } from "../pressed-link.ts"
import { hasChanges } from "./has-changes.ts"

type Props = {
  isUnsaved: boolean
  /** What would not be saved, a whole sentence. Without it there is nothing to lose, and no question. */
  lossNotice?: string
  /** What gets the focus when the link the dialog was opened by is gone, before the title of the page. */
  nextFocusId?: string
}

const questionStyle = css({
  width: "min(460px, 100% - var(--space-8))",
  maxWidth: "none",
  padding: 0,
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-dialog)",
  backgroundColor: "var(--bg-surface-raised)",
  boxShadow: "var(--elev-4)",
  color: "var(--text-primary)",
  overscrollBehavior: "contain",
  "&::backdrop": { backgroundColor: "var(--overlay)" },
  // It has no address, so it is not a page that fades (02f).
  "@media (prefers-reduced-motion: no-preference)": {
    "&, &::backdrop": {
      opacity: 0,
      transition:
        "opacity var(--motion-short) var(--ease-change), display var(--motion-short) allow-discrete, overlay var(--motion-short) allow-discrete",
    },
    "&[open], &[open]::backdrop": { opacity: 1 },
    "@starting-style": { "&[open], &[open]::backdrop": { opacity: 0 } },
  },
})

/* The whole of the question, so that a press on the `<dialog>` itself is one beside it. */
const contentStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-3)",
  padding: "var(--space-6)",
  "& > h2": { font: "var(--type-question)" },
  "& > p": {
    margin: 0,
    color: "var(--text-secondary)",
    overflowWrap: "anywhere",
  },
})

const actionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "space-between",
  gap: "var(--space-2)",
  paddingTop: "var(--space-1)",
})

/**
 * What a `Dialog` that is a page cannot do in HTML: it keeps the keyboard inside, takes Escape and a
 * press beside it for the way out, and asks before a change is lost (12h). Every way out is the link
 * that closes the dialog, so there is one place that asks: the navigation (log 0009).
 */
export const DialogGuard = clientEntry(
  import.meta.url,
  function DialogGuard(handle: Handle<Props>) {
    const titleId = `dialog-guard-${handle.id}`
    const noticeId = `${titleId}-notice`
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
      const openerName = recallOpenerName(pathname)
      let isSending = false
      /** From the press on, because a browser may announce one save as two navigations. */
      let isSubmitted = false
      let isPressedInside = false
      /** The last field with the focus, for a dialog the browser has closed by itself. */
      let lastField: EventTarget | null = null
      let lastSelection: [number, number] | null = null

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
      // Chrome gives the focus back to a field without its caret, and typing would do nothing.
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
          focusInvalid(form)
        },
        { signal }
      )

      // Before the listener of the runtime, which leaves a navigation that was refused alone.
      window.navigation?.addEventListener(
        "navigate",
        (event) => {
          if (question === undefined || !isLosing()) return
          if (!event.cancelable || event.formData !== null) return
          // The browser asks about these by itself, in the words of `beforeunload`.
          if (event.navigationType === "reload") return
          if (event.hashChange || event.downloadRequest !== null) return
          event.preventDefault()
          const { key, url } = event.destination
          leave = () => {
            if (event.navigationType === "traverse") {
              window.navigation.traverseTo(key)
            } else if (url === closeLink.href) {
              closeLink.click()
            } else {
              window.navigation.navigate(url)
            }
          }
          question.close()
          question.showModal()
        },
        { capture: true, signal }
      )
      window.addEventListener(
        "beforeunload",
        (event) => {
          if (!isLosing()) return
          event.preventDefault()
          event.returnValue = ""
        },
        { signal }
      )

      // The link the dialog was opened by leads to its address, whatever parameters it carries. Of
      // several it is the one that was pressed. A gap that was filled in is gone, and then it is the
      // button that stays: only the other gaps carry `data-opener`. A save may have moved the record to
      // another page of the list, and the link with it, and what comes after a deletion is another page.
      // The way out of a dialog that came after this one may lead here too, and so may a link of the page
      // that lies `inert` under that dialog.
      signal.addEventListener("abort", () => {
        setTimeout(() => {
          const path = CSS.escape(pathname)
          const links = [
            ...document.querySelectorAll<HTMLElement>(
              `a:not([data-dialog-close], [inert] *):is([href="${path}"], [href^="${path}?"])`
            ),
          ]
          const opener =
            links.find((link) => readOpenerName(link) === openerName) ??
            links.find(({ dataset }) => dataset.opener === undefined) ??
            links[0] ??
            findNextFocus(handle.props.nextFocusId)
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
    const guardParent = ref((node, signal) => {
      if (node instanceof HTMLDialogElement) question = node
      guard(node.parentElement!.closest("dialog")!, signal)
    })

    return () => {
      const { lossNotice } = handle.props
      if (lossNotice === undefined) return <span hidden mix={guardParent} />
      return (
        <dialog
          aria-describedby={noticeId}
          aria-labelledby={titleId}
          mix={[
            questionStyle,
            guardParent,
            on("click", (event) => {
              if (event.target === question) question?.close()
            }),
          ]}
        >
          <div mix={contentStyle}>
            <h2 id={titleId}>Zavřít bez uložení?</h2>
            <p id={noticeId}>{lossNotice}</p>
            <div mix={actionsStyle}>
              <Button autofocus mix={on("click", () => question?.close())}>
                Zpět do formuláře
              </Button>
              <Button
                mix={on("click", () => {
                  isDiscarded = true
                  question?.close()
                  leave()
                })}
                variant="failure"
              >
                Zahodit změny
              </Button>
            </div>
          </div>
        </dialog>
      )
    }
  }
)

function findNextFocus(id: string | undefined): HTMLElement | null {
  const next = id === undefined ? null : document.getElementById(id)
  return next?.closest("[inert]") ? null : next
}

function isInWindow(element: Element): boolean {
  const { bottom, top } = element.getBoundingClientRect()
  return top >= 0 && bottom <= innerHeight
}

/**
 * What to read before the form is sent again. Without it the field to correct first, or in a group the
 * option that holds, or the first one. When the form is refused as a whole, it is the field the browser
 * would stop at, which the server has emptied. One that is not in sight says so by its `invalid`, and
 * whoever has hidden it knows where to go instead.
 */
function focusInvalid(form: HTMLFormElement) {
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

type TextField = HTMLInputElement | HTMLTextAreaElement

const isText = (field: EventTarget | null): field is TextField =>
  field instanceof HTMLTextAreaElement ||
  (field instanceof HTMLInputElement && field.type === "text")

function readSelection(field: EventTarget | null): [number, number] | null {
  if (!isText(field)) return null
  return [field.selectionStart ?? 0, field.selectionEnd ?? 0]
}

/** Opens the folded part of the form that a field is in. */
function unfold(field: EventTarget | null) {
  const details = field instanceof Element ? field.closest("details") : null
  if (details !== null) details.open = true
}