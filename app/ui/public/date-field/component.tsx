import { css, type Handle, on, ref, type RemixNode } from "remix/component"

import {
  DATE_PRECISIONS,
  type DatePrecision,
  keepTogether,
  readDateSpan,
} from "../../../utils/public/date-text.ts"
import { FieldInput } from "../field-input/component.tsx"
import { Field } from "../field/component.tsx"
import { choosePrecision, isPressed } from "./choose-precision.ts"
import { describeDate } from "./describe-date.ts"

type Props = {
  /** The `FieldLabel`. */
  children: RemixNode
  defaultValue?: string
  /** Why the server refused the date, shown until the text can be read again. */
  errors?: string[]
  name: string
}

const HINT = `Napiš, co víš: ${keepTogether("12. 5. 1923")}, ${keepTogether("9. 1940")} nebo 1931. Co trvalo déle: 1940–1948.`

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
  "&:empty": { visibility: "hidden" },
})

/**
 * A date or a span of two written as one text, which may say less than a day (15c). The text is all
 * the form sends: the buttons only write it, and the sentence under them says how it was read. An
 * island draws it.
 */
export function DateField(handle: Handle<Props>) {
  const descriptionId = `date-field-${handle.id}`
  let input: HTMLInputElement
  let text = handle.props.defaultValue ?? ""
  let typed = text
  let isLeft = false
  let question: string | undefined
  /** The errors the person has already answered; the server's next ones are another array. */
  let settledErrors: string[] | undefined

  function setText(next: string) {
    text = next
    if (readDateSpan(text) !== undefined) settledErrors = handle.props.errors
  }

  function choose(precision: DatePrecision) {
    const choice = choosePrecision(typed, text, precision)
    if (choice === undefined) return
    question = undefined
    if ("text" in choice) {
      setText(choice.text)
      input.value = text
    } else {
      // The focus comes first: leaving the field is what takes a question away.
      input.focus()
      input.setSelectionRange(...choice.selection)
      question = choice.question
      isLeft = true
    }
    void handle.update()
  }

  return () => {
    const { children, defaultValue, name } = handle.props
    const errors =
      handle.props.errors === settledErrors ? undefined : handle.props.errors
    const { isWarning, lines } =
      question === undefined
        ? describeDate(text, isLeft)
        : { isWarning: false, lines: [question] }

    return (
      <div mix={dateFieldStyle}>
        <Field describedBy={descriptionId} errors={errors} hint={HINT}>
          {children}
          <FieldInput
            autoComplete="off"
            defaultValue={defaultValue}
            mix={[
              ref((node) => {
                input = node
                // Somebody may have typed before the script came, or the browser put a text back.
                if (input.value === text) return
                typed = input.value
                setText(typed)
                void handle.update()
              }),
              on("input", () => {
                // Once left, a text that cannot be read is wrong until it can be.
                if (readDateSpan(text) !== undefined) isLeft = false
                question = undefined
                typed = input.value
                setText(typed)
                void handle.update()
              }),
              on("blur", () => {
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
          {/* An error of the server speaks alone. */}
          {!errors?.length && lines.map((line) => <div key={line}>{line}</div>)}
        </div>
      </div>
    )
  }
}