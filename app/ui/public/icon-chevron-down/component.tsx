import { type Handle } from "remix/component"

import { type IconProps } from "../icon-props.ts"

/** An arrow down, for a choice that opens (17a), as decoration in the colour of its surroundings. */
export function IconChevronDown(handle: Handle<IconProps>) {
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
        <path d="m6 9.5 6 6 6-6" />
      </svg>
    )
  }
}