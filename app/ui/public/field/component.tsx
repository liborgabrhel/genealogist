import { css, type Handle, type RemixNode } from "remix/component"

type Props = {
  /** `FieldLabel`, then the control: `FieldInput`, `FieldSelect` or `FieldTextArea`. */
  children: RemixNode
  /** Why the server refused the value. It stands in place of the hint. */
  errors?: string[]
  hint?: string
  /** The hint starts with _Povinné_ and the control is `required`. */
  isRequired?: boolean
}

export type FieldContext = {
  controlId: string
  /** The line under the control, when there is one. */
  describedBy: string | undefined
  isInvalid: boolean
  isRequired: boolean
}

const fieldStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-1)",
  width: "100%",
})

const noteStyle = css({
  color: "var(--text-muted)",
  font: "var(--type-hint)",
  '&[data-tone="danger"]': { color: "var(--danger-text)" },
})

/** A label, its control and the hint or the error under it (02b), tied together by their ids. */
export function Field(handle: Handle<Props, FieldContext>) {
  const controlId = `field-${handle.id}`
  const noteId = `${controlId}-note`

  return () => {
    const { children, errors = [], hint, isRequired = false } = handle.props
    const isInvalid = errors.length > 0
    const hints = [isRequired ? "Povinné." : undefined, hint].filter(
      (sentence) => sentence !== undefined
    )
    const hasNote = isInvalid || hints.length > 0

    handle.context.set({
      controlId,
      describedBy: hasNote ? noteId : undefined,
      isInvalid,
      isRequired,
    })

    return (
      <div mix={fieldStyle}>
        {children}
        {hasNote && (
          <div
            data-tone={isInvalid ? "danger" : undefined}
            id={noteId}
            mix={noteStyle}
          >
            {isInvalid
              ? errors.map((error) => <div key={error}>{error}</div>)
              : hints.join(" ")}
          </div>
        )}
      </div>
    )
  }
}