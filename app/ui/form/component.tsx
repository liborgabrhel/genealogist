import { css, type Handle, type Props as ElementProps } from "remix/component"

type Props = Omit<ElementProps<"form">, "method" | "mix"> & {
  /** What is wrong with the form as a whole rather than with one field. */
  errors?: string[]
}

const formStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  alignItems: "start",
  gap: "var(--space-6)",
  width: "100%",
  // The width of the form in 12b.
  maxWidth: "720px",
})

const errorsStyle = css({
  color: "var(--danger-text)",
  "&:empty": { display: "none" },
})

export function Form(handle: Handle<Props>) {
  return () => {
    const { children, errors = [], ...rest } = handle.props
    return (
      <form {...rest} method="post" mix={formStyle}>
        {/* Always here: the runtime pairs the fields after it by their order. */}
        <div mix={errorsStyle}>
          {errors.map((error) => (
            <div key={error}>{error}</div>
          ))}
        </div>
        {children}
      </form>
    )
  }
}