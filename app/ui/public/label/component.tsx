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
      <label htmlFor={htmlFor} mix={css({ fontWeight: 500 })}>
        {children} {required && "*"}
      </label>
    )
  }
}