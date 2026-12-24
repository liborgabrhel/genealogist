import { type Handle } from "remix/component"

import { type IconProps } from "../public/icon-props.ts"

/** A plus, for adding a record (12a), as decoration in the colour of its surroundings. */
export function IconPlus(handle: Handle<IconProps>) {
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
        <path d="M5 12h14M12 5v14" />
      </svg>
    )
  }
}