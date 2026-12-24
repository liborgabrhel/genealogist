import { css, type Handle, type Props as ElementProps } from "remix/component"

import { ErrorMessages } from "../public/error-messages/component.tsx"

type Props = Omit<ElementProps<"form">, "method" | "mix"> & {
  /** What is wrong with the form as a whole rather than with one field. */
  errors?: string[]
}

const formStyle = css({
  display: "grid",
  position: "relative",
  gridAutoFlow: "row",
  gridAutoRows: "auto",
  alignItems: "start",
  justifyItems: "start",
  width: "100%",
})

export function Form(handle: Handle<Props>) {
  return () => {
    const { children, errors, ...rest } = handle.props
    return (
      <form {...rest} method="post" mix={formStyle}>
        <ErrorMessages errors={errors} />
        {children}
      </form>
    )
  }
}