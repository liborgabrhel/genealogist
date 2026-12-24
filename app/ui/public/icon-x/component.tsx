import { type Handle } from "remix/component"

import { type IconProps } from "../icon-props.ts"

/** A cross, for closing (10c), as decoration in the colour of its surroundings. */
export function IconX(handle: Handle<IconProps>) {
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
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
    )
  }
}