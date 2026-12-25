import {
  clientEntry,
  type Handle,
  type NavigationEvent,
  ref,
  type RemixNode,
} from "remix/component"

import { Button } from "../button/component.tsx"
import { hiddenTextStyle } from "../hidden-text-style.ts"

type Props = {
  children: RemixNode
  /** The id of what a screen reader reads with the button, such as what will be saved. */
  describedBy?: string
  /** `failure` when the form deletes something. */
  variant?: "primary" | "failure"
  /** What the button says while the form is on its way, _Ukládání…_. */
  waitingLabel: string
}

/** A quicker answer shows no wait, which would only flicker. */
const WAIT_DELAY = 300

/** Two taps closer than this are one double tap, in milliseconds. */
const DOUBLE_TAP = 500

/**
 * The main button of a form. While the form is on its way it says so and the form cannot be sent
 * again, which would save the record twice. Without a script it is an ordinary submit button.
 */
export const SubmitButton = clientEntry(
  import.meta.url,
  function SubmitButton(handle: Handle<Props>) {
    let isSent = false
    let isWaiting = false
    let pointerType = "mouse"
    let tappedAt = -Infinity

    /** Not every browser says with the click what made it. */
    function rememberPointer(event: PointerEvent) {
      pointerType = event.pointerType
    }

    /**
     * The page may come back between the two presses of a double click, with a button that now confirms
     * what nobody has read yet (14k). A finger makes two single clicks, which only the time tells. A
     * click of a keyboard has no count.
     */
    function stopSecondPress(event: MouseEvent) {
      const { detail, target, timeStamp } = event
      if (!(target instanceof Element && target.closest('[type="submit"]'))) {
        return
      }
      const isTap = detail > 0 && pointerType !== "mouse"
      const isSecond =
        detail > 1 || (isTap && timeStamp - tappedAt < DOUBLE_TAP)
      if (isTap) tappedAt = timeStamp
      if (isSecond) event.preventDefault()
    }

    async function follow(event: NavigationEvent, signal: AbortSignal) {
      isSent = true
      const timer = setTimeout(() => {
        isWaiting = true
        void handle.update()
      }, WAIT_DELAY)
      try {
        await event.finished
      } catch {
        // The page says what went wrong; here only the wait ends.
      }
      clearTimeout(timer)
      if (signal.aborted) return
      isSent = false
      isWaiting = false
      void handle.update()
    }

    return () => {
      const { children, describedBy, waitingLabel } = handle.props
      const { variant = "primary" } = handle.props
      return (
        <>
          <Button
            aria-describedby={describedBy}
            isWaiting={isWaiting}
            mix={ref((button, signal) => {
              // The runtime follows a form only after every listener has let its submit through.
              document.addEventListener(
                "submit",
                (event) => {
                  if (isSent && event.target === button.form) {
                    event.preventDefault()
                  }
                },
                { signal }
              )
              // On the form, because another button in it can send it too. A link in it, such as
              // _Zrušit_, sends nothing.
              button.form?.addEventListener(
                "rmx:navigation",
                (event) => {
                  const navigation = event as NavigationEvent
                  if (navigation.element === button.form) {
                    void follow(navigation, signal)
                  }
                },
                { signal }
              )
              button.form?.addEventListener("pointerdown", rememberPointer, {
                signal,
              })
              button.form?.addEventListener("click", stopSecondPress, {
                signal,
              })
            })}
            type="submit"
            variant={variant}
            waitingLabel={waitingLabel}
          >
            {children}
          </Button>
          <span mix={hiddenTextStyle} role="status">
            {isWaiting ? waitingLabel : ""}
          </span>
        </>
      )
    }
  }
)