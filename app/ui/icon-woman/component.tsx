import { type Handle } from "remix/component"

import { type IconProps } from "../public/icon-props.ts"

/** The sign of a woman (12b), as decoration in the colour of its surroundings. */
export function IconWoman(handle: Handle<IconProps>) {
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
        <circle cx="12" cy="9" r="5.5" />
        <path d="M12 14.5V22M8.5 18.5h7" />
      </svg>
    )
  }
}