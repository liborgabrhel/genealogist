import { type Handle } from "remix/component"

import { type IconProps } from "../public/icon-props.ts"

/** An arrow to the right, for the page after (02g), as decoration in the colour of its surroundings. */
export function IconArrowRight(handle: Handle<IconProps>) {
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
        <path d="M5 12h14M12.5 5.5 19 12l-6.5 6.5" />
      </svg>
    )
  }
}