import { css, type Handle, type Props as ElementProps } from "remix/component"

import {
  buttonAttributes,
  type ButtonLook,
  buttonStyle,
} from "../button-style.ts"
import { IconSpinner } from "../icon-spinner/component.tsx"

type Props = Omit<ElementProps<"button">, "aria-busy" | "class"> &
  ButtonLook & {
    /** Shows `waitingLabel`. The button keeps the focus, so its owner refuses another press. */
    isWaiting?: boolean
    /** What the button says while it waits, _Ukládání…_. Its place is kept, so nothing moves. */
    waitingLabel?: string
  }

/* Both labels lie in one cell, which is as wide as the longer one. */
const labelsStyle = css({
  display: "grid",
  justifyItems: "center",
  "& > *": {
    display: "inline-flex",
    gridArea: "1 / 1",
    alignItems: "center",
    gap: "var(--space-2)",
  },
  "& > [data-waiting]": { visibility: "hidden" },
  '[aria-busy="true"] > & > *': { visibility: "hidden" },
  '[aria-busy="true"] > & > [data-waiting]': { visibility: "visible" },
})

const spinnerStyle = css({
  "@keyframes button-spin": { to: { rotate: "360deg" } },
  "@media (prefers-reduced-motion: no-preference)": {
    '[aria-busy="true"] &': { animation: "button-spin 900ms linear infinite" },
  },
})

/** A button of 02a, secondary unless `variant` says otherwise. */
export function Button(handle: Handle<Props>) {
  return () => {
    const {
      children,
      isWaiting = false,
      mix,
      size,
      type = "button",
      variant,
      waitingLabel,
      ...attributes
    } = handle.props

    return (
      <button
        {...attributes}
        {...buttonAttributes({ size, variant })}
        aria-busy={isWaiting ? "true" : undefined}
        mix={[buttonStyle, mix]}
        type={type}
      >
        {waitingLabel === undefined ? (
          children
        ) : (
          <span mix={labelsStyle}>
            <span>{children}</span>
            <span data-waiting="">
              <IconSpinner mix={spinnerStyle} />
              {waitingLabel}
            </span>
          </span>
        )}
      </button>
    )
  }
}