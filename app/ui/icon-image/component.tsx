import { type Handle } from "remix/component"

import { type IconProps } from "../public/icon-props.ts"

/** A picture, for the photos (01e), as decoration in the colour of its surroundings. */
export function IconImage(handle: Handle<IconProps>) {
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
        <rect x="3.5" y="4" width="17" height="16" rx="2" />
        <circle cx="9" cy="9.5" r="1.5" />
        <path d="m4 17 5-4.5 4 3.5 3-2.5 4.5 4" />
      </svg>
    )
  }
}