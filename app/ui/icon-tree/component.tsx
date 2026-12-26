import { type Handle } from "remix/component"

import { type IconProps } from "../public/icon-props.ts"

/** A box over two others, for the tree (01e), as decoration in the colour of its surroundings. */
export function IconTree(handle: Handle<IconProps>) {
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
        <rect height="5" rx="1" width="6" x="9" y="3" />
        <rect height="5" rx="1" width="6" x="3" y="16" />
        <rect height="5" rx="1" width="6" x="15" y="16" />
        <path d="M12 8v4M6 16v-4h12v4" />
      </svg>
    )
  }
}