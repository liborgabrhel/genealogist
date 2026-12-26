import { css, type Handle, type RemixNode } from "remix/component"

import { ToneMark } from "../tone-mark/component.tsx"

type Props = {
  /** Offers to send the form again as it is. */
  canRetry?: boolean
  /** An `<a>` to where it can be put right, when that is not in the form. */
  children?: RemixNode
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
  "& > a": {
    position: "relative",
    marginLeft: "auto",
    color: "var(--danger-pressed)",
    font: "var(--type-label)",
    textUnderlineOffset: "3px",
    whiteSpace: "nowrap",
    // As high as a finger needs.
    "&::before": {
      content: '""',
      position: "absolute",
      inset: "-12px calc(-1 * var(--space-2))",
    },
  },
  // The link stands under the sentence, in line with it.
  "@media (width < 48rem)": {
    "&:has(> a)": { flexWrap: "wrap" },
    "&:has(> a) > div": { flex: "1 1 calc(100% - 34px)" },
    "& > a": { marginLeft: "34px" },
  },
})

/** What is wrong with the form as a whole (02d). */
export function FormFailure(handle: Handle<Props>) {
  return () => {
    const { canRetry = false, children, errors } = handle.props
    return (
      <div mix={failureStyle}>
        <ToneMark tone="danger" />
        <div>
          {errors.map((error) => (
            <div key={error}>{error}</div>
          ))}
        </div>
        {canRetry && <button type="submit">Zkusit znovu</button>}
        {children}
      </div>
    )
  }
}