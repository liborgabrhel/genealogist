import { type Handle } from "remix/component"

import { type IconProps } from "../public/icon-props.ts"

/** A magnifying glass, for the search (02g), as decoration in the colour of its surroundings. */
export function IconSearch(handle: Handle<IconProps>) {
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
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.9-3.9" />
      </svg>
    )
  }
}