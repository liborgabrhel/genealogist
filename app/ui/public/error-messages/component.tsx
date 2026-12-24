import { type Handle } from "remix/component"

type Props = {
  errors?: string[]
  /** What the field's `aria-describedby` points at. */
  id?: string
}

export function ErrorMessages(handle: Handle<Props>) {
  return () => {
    const { errors = [], id } = handle.props
    return (
      <div id={id}>
        {errors.map((error) => (
          <div key={error}>{error}</div>
        ))}
      </div>
    )
  }
}