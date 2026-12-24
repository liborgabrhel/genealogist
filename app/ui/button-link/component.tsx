import { type Handle, type Props as ElementProps } from "remix/component"

import {
  buttonAttributes,
  type ButtonLook,
  buttonStyle,
} from "../public/button-style.ts"

type Props = Omit<ElementProps<"a">, "class" | "mix" | "role"> &
  ButtonLook & { href: string }

/** A link drawn as a button (02a), for an action that leads to another page. */
export function ButtonLink(handle: Handle<Props>) {
  return () => {
    const { size, variant, ...attributes } = handle.props
    return (
      <a
        {...attributes}
        {...buttonAttributes({ size, variant })}
        mix={buttonStyle}
      />
    )
  }
}