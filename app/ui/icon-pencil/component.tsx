import { type Handle } from "remix/component"

import { type IconProps } from "../public/icon-props.ts"

/** A pencil, for correcting (02g), as decoration in the colour of its surroundings. */
export function IconPencil(handle: Handle<IconProps>) {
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
        <path d="M4 20h4L19.5 8.5l-4-4L4 16zM13.5 6.5l4 4" />
      </svg>
    )
  }
}