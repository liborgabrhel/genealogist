import { css, type Handle } from "remix/component"

import { ToneMark } from "../tone-mark/component.tsx"

type Props = {
  /** Offers to send the form again as it is. */
  canRetry: boolean
  errors: string[]
}

const failureStyle = css({
  display: "flex",
  alignItems: "center",
  gap: "var(--space-3)",
  padding: "var(--space-3) var(--space-4)",
  border: "1px solid var(--danger-line)",
  borderRadius: "var(--radius-row)",
  backgroundColor: "var(--danger-tint)",
  color: "var(--danger-text)",
  font: "var(--type-hint)",
  overflowWrap: "anywhere",
  "& > div": { minWidth: 0 },
  "& > button": {
    marginLeft: "auto",
    padding: 0,
    border: 0,
    backgroundColor: "transparent",
    color: "var(--danger-pressed)",
    cursor: "pointer",
    font: "var(--type-label)",
    whiteSpace: "nowrap",
  },
  "& > button:hover": { textDecoration: "underline" },
})

/** What is wrong with the form as a whole (02d). */
export function FormFailure(handle: Handle<Props>) {
  return () => {
    const { canRetry, errors } = handle.props
    return (
      <div mix={failureStyle}>
        <ToneMark tone="danger" />
        <div>
          {errors.map((error) => (
            <div key={error}>{error}</div>
          ))}
        </div>
        {canRetry && <button type="submit">Zkusit znovu</button>}
      </div>
    )
  }
}