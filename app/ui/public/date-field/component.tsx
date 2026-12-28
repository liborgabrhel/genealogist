import { css, type Handle, on, ref, type RemixNode } from "remix/component"

import {
  DATE_PRECISIONS,
  type DatePrecision,
  keepTogether,
  readDateSpan,
} from "../../../utils/public/date-text.ts"
import { FieldInput } from "../field-input/component.tsx"
import { Field } from "../field/component.tsx"
import { type Choice, choosePrecision, isPressed } from "./choose-precision.ts"
import { type DateDescription, describeDate } from "./describe-date.ts"

type Props = {
  /** The `FieldLabel`. */
  children: RemixNode
  defaultValue?: string
  /** The id of what else is said of the date, read last. */
  describedBy?: string
  /** Why the server refused the date, shown until the text can be read again. */
  errors?: string[]
  /** It gets the focus when the form opens. */
  isFocused?: boolean
  /** Takes one date and no span, for what happened at one moment. */
  isSingle?: boolean
  /** Of a single date, the text the archive has: one from before may be a span. */
  recordedText?: string
  name: string
}

const SINGLE_HINT = `Napiš, co víš: ${keepTogether("12. 5. 1923")}, ${keepTogether("9. 1940")} nebo 1931.`
const HINT = `${SINGLE_HINT} Co trvalo déle: 1940–1948.`

const PRECISION_NAMES: Record<DatePrecision, string> = {
  day: "celé datum",
  month: "měsíc a rok",
  year: "jen rok",
  around: "okolo roku",
  unknown: "neznámé",
}

const dateFieldStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-2)",
  width: "100%",
  containerType: "inline-size",
  // Without a script the text is all there is, and it can say everything.
  "@media (scripting: none)": { "& > :not(:first-child)": { display: "none" } },
})

const precisionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  gap: "var(--space-2)",
})

/* The states stand in the order in which a later one wins. */
const precisionStyle = css({
  minHeight: "32px",
  padding: "0 11px",
  border: "1px solid transparent",
  borderRadius: "var(--radius-round)",
  backgroundColor: "var(--bg-inset)",
  color: "var(--text-secondary)",
  cursor: "pointer",
  font: "var(--type-hint)",
  whiteSpace: "nowrap",
  "@media (width < 48rem)": { minHeight: "44px" },
  "&:hover": {
    backgroundColor: "var(--bg-subtle)",
    color: "var(--text-primary)",
  },
  '&[aria-pressed="mixed"]': {
    borderColor: "var(--accent-solid)",
    color: "var(--accent-text)",
  },
  '&:active, &[aria-pressed="true"]': {
    borderColor: "var(--accent-solid)",
    backgroundColor: "var(--accent-subtle)",
    color: "var(--accent-text)",
  },
  '&[aria-pressed="true"]': { cursor: "default" },
  // Forced colours draw every border alike and leave out the fill.
  "@media (forced-colors: active)": {
    '&[aria-pressed="mixed"]': { borderStyle: "dashed" },
    '&[aria-pressed="true"]': {
      backgroundColor: "Highlight",
      color: "HighlightText",
      forcedColorAdjust: "none",
    },
  },
})

const descriptionStyle = css({
  display: "grid",
  alignContent: "center",
  // Two lines have their place even when there is one, so nothing moves while somebody types.
  minHeight: "calc(2lh + 22px)",
  padding: "10px 12px",
  border: "1px solid transparent",
  borderRadius: "var(--radius-row)",
  backgroundColor: "var(--bg-inset)",
  color: "var(--text-secondary)",
  font: "var(--type-hint)",
  '&[data-tone="warning"]': {
    borderColor: "var(--warning-line)",
    backgroundColor: "var(--warning-tint)",
    color: "var(--warning-text)",
  },
  // The longest question takes three lines in a narrow column.
  "@container (width < 14.5rem)": { minHeight: "calc(3lh + 22px)" },
  // Not hidden, or a screen reader would miss the sentence that comes back.
  "&:empty": { backgroundColor: "transparent" },
})

/**
 * A date or a span of two written as one text, which may say less than a day (15c). The text is all
 * the form sends: the buttons only write it, and the sentence under them says how it was read. An
 * island draws it.
 */
export function DateField(handle: Handle<Props>) {
  const descriptionId = `date-field-${handle.id}`
  let input: HTMLInputElement
  let { defaultValue } = handle.props
  let text = defaultValue ?? ""
  let typed = text
  let isLeft = false
  let question: string | undefined
  /** The errors the person has already answered; the server's next ones are another array. */
  let settledErrors: string[] | undefined

  /**
   * Whether the text is a span the field does not take. One the archive has from before is refused only
   * once somebody writes in the field.
   */
  function isRefusedSpan() {
    return (
      handle.props.isSingle === true &&
      text !== handle.props.recordedText &&
      readDateSpan(text)?.end != null
    )
  }

  const isAccepted = () => readDateSpan(text) !== undefined && !isRefusedSpan()

  function setText(next: string) {
    text = next
    if (isAccepted()) settledErrors = handle.props.errors
  }

  /** Takes over a text that came to the control without a key pressed here. */
  function readInput() {
    if (input.value === text) return
    isLeft = false
    question = undefined
    typed = input.value
    setText(typed)
    void handle.update()
  }

  function choose(precision: DatePrecision) {
    const isSpan = handle.props.isSingle && readDateSpan(text)?.end != null
    const choice: Choice | undefined = isSpan
      ? { selection: [0, text.length] }
      : choosePrecision(typed, text, precision)
    question = undefined
    if (choice !== undefined && "text" in choice) {
      setText(choice.text)
      input.value = text
    } else if (choice !== undefined) {
      // The focus comes first: leaving the field is what takes a question away.
      input.focus()
      input.setSelectionRange(...choice.selection)
      question = choice.question
      isLeft = true
    }
    void handle.update()
  }

  function describe(errors: string[] | undefined): DateDescription {
    if (question !== undefined) return { isWarning: false, lines: [question] }
    // An error of the server already says how the text was read.
    if (errors?.length) return { isWarning: false, lines: [] }
    return describeDate(text, isLeft, isRefusedSpan())
  }

  return () => {
    const { children, describedBy, isFocused, isSingle, name } = handle.props
    if (handle.props.defaultValue !== defaultValue) {
      // The runtime keeps the field when a link leads to the same form of another record.
      defaultValue = handle.props.defaultValue
      handle.queueTask(readInput)
    }
    const errors =
      handle.props.errors === settledErrors ? undefined : handle.props.errors
    const { isWarning, lines } = describe(errors)

    return (
      <div mix={dateFieldStyle}>
        <Field
          describedBy={[descriptionId, describedBy].filter(Boolean).join(" ")}
          errors={errors}
          hint={isSingle ? SINGLE_HINT : HINT}
        >
          {children}
          <FieldInput
            autoComplete="off"
            autofocus={isFocused}
            defaultValue={defaultValue}
            mix={[
              ref((node) => {
                input = node
                // Somebody may have typed before the script came, or the browser put a text back.
                readInput()
              }),
              on("input", () => {
                // Once left, a text that cannot be read is wrong until it can be.
                if (isAccepted()) isLeft = false
                question = undefined
                typed = input.value
                setText(typed)
                void handle.update()
              }),
              on("blur", () => {
                // Another window took the focus, and gives it back to the field.
                if (document.activeElement === input) return
                isLeft = true
                question = undefined
                void handle.update()
              }),
            ]}
            name={name}
            spellCheck={false}
          />
        </Field>
        <div aria-label="Přesnost data" mix={precisionsStyle} role="group">
          {DATE_PRECISIONS.map((precision) => (
            <button
              key={precision}
              aria-pressed={isPressed(text, precision)}
              mix={[precisionStyle, on("click", () => choose(precision))]}
              type="button"
            >
              {PRECISION_NAMES[precision]}
            </button>
          ))}
        </div>
        <div
          data-tone={isWarning ? "warning" : undefined}
          id={descriptionId}
          mix={descriptionStyle}
          role="status"
        >
          {lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      </div>
    )
  }
}