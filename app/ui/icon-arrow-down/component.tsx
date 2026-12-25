import { type Handle } from "remix/component"

import { type IconProps } from "../public/icon-props.ts"

/** An arrow down, for a list sorted from the last (02g), as decoration in the colour of its surroundings. */
export function IconArrowDown(handle: Handle<IconProps>) {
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
        <path d="M12 5v14M5.5 12.5 12 19l6.5-6.5" />
      </svg>
    )
  }
}