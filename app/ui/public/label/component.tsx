import { css, type Handle } from "remix/component"

type Props = {
  children: string
  htmlFor: string
  required?: boolean
}

export function Label(handle: Handle<Props>) {
  return () => {
    const { children, htmlFor, required } = handle.props
    return (
      <label
        htmlFor={htmlFor}
        mix={css({
          fontSize: "1rem",
          fontWeight: "var(--font-weight-medium)",
        })}
      >
        {children} {required && "*"}
      </label>
    )
  }
}