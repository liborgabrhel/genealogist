import { type Handle } from "remix/component"

import { type IconProps } from "../public/icon-props.ts"

/** A triangle for what has to be weighed first (02d), as decoration in the colour of its surroundings. */
export function IconWarning(handle: Handle<IconProps>) {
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
        <path d="M12 4 2.8 19.5h18.4zM12 10v4.5M12 17.2v.1" />
      </svg>
    )
  }
}