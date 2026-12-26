import { type Handle } from "remix/component"

import { type IconProps } from "../icon-props.ts"

/** A minus, for making a drawing smaller (02j), as decoration in the colour of its surroundings. */
export function IconMinus(handle: Handle<IconProps>) {
  return () => {
    const { mix, size = 16, ...attributes } = handle.props
    return (
      <svg
        aria-hidden="true"
        fill="none"
        focusable="false"
        height={size}
        stroke="currentColor"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="1.75"
        viewBox="0 0 24 24"
        width={size}
        {...attributes}
        mix={mix}
      >
        <path d="M5 12h14" />
      </svg>
    )
  }
}