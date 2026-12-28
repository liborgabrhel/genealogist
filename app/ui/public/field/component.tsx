import { css, type Handle, type RemixNode } from "remix/component"

type Props = {
  /**
   * `FieldLabel`, then the control: `FieldInput`, `FieldSelect` or `FieldTextArea`. A `Checkbox` stands
   * alone, because it is its own label.
   */
  children: RemixNode
  /** The id of what else describes the control, read after the hint. */
  describedBy?: string
  /** Why the server refused the value. It stands in place of the hint. */
  errors?: string[]
  hint?: string
  /** The hint starts with _Povinné_ and the control is `required`. */
  isRequired?: boolean
  /** What there is to say of the value as it stands, in place of the hint but not of an error (02m). */
  note?: { content: RemixNode; isDoubt?: boolean }
}

export type FieldContext = {
  controlId: string
  /** The ids of the line under the control and of what else describes it. */
  describedBy: string | undefined
  isInvalid: boolean
  isRequired: boolean
  /** What `FieldGroupLabel` is found by, where no `<label>` can point at the control. */
  labelId: string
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
  '&[data-tone="warning"]': { color: "var(--warning-text)" },
})

/** A label, its control and the hint or the error under it (02b), tied together by their ids. */
export function Field(handle: Handle<Props, FieldContext>) {
  const controlId = `field-${handle.id}`
  const noteId = `${controlId}-note`

  return () => {
    const {
      children,
      describedBy,
      errors = [],
      hint,
      isRequired = false,
      note,
    } = handle.props
    const isInvalid = errors.length > 0
    const hints = [isRequired ? "Povinné." : undefined, hint].filter(
      (sentence) => sentence !== undefined
    )
    const hasNote = isInvalid || note !== undefined || hints.length > 0
    const tone = isInvalid ? "danger" : note?.isDoubt ? "warning" : undefined

    handle.context.set({
      controlId,
      describedBy:
        [hasNote ? noteId : undefined, describedBy].filter(Boolean).join(" ") ||
        undefined,
      isInvalid,
      isRequired,
      labelId: `${controlId}-label`,
    })

    return (
      <div mix={fieldStyle}>
        {children}
        {hasNote && (
          <div data-tone={tone} id={noteId} mix={noteStyle}>
            {isInvalid
              ? errors.map((error) => <div key={error}>{error}</div>)
              : (note?.content ?? hints.join(" "))}
          </div>
        )}
      </div>
    )
  }
}