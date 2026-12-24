import { type Handle } from "remix/component"

import { type IconProps } from "../icon-props.ts"

/** An open ring, for a wait (02a), as decoration in the colour of its surroundings. */
export function IconSpinner(handle: Handle<IconProps>) {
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
        <path d="M20.5 12a8.5 8.5 0 1 1-6-8.1" />
      </svg>
    )
  }
}