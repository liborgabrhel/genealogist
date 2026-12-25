import { type Handle } from "remix/component"

import { type IconProps } from "../public/icon-props.ts"

/** Two chevrons apart, for what a list can be sorted by (02g), as decoration in the colour of its surroundings. */
export function IconChevronsUpDown(handle: Handle<IconProps>) {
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
        <path d="m7.5 15 4.5 4.5 4.5-4.5M7.5 9 12 4.5 16.5 9" />
      </svg>
    )
  }
}