import { type Handle } from "remix/component"

import { type IconProps } from "../public/icon-props.ts"

/** A tick, for what was done (10c), as decoration in the colour of its surroundings. */
export function IconCheck(handle: Handle<IconProps>) {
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
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
    )
  }
}