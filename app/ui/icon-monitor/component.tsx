import { type Handle } from "remix/component"

import { type IconProps } from "../public/icon-props.ts"

/** A monitor, for the system's theme (01e), as decoration in the colour of its surroundings. */
export function IconMonitor(handle: Handle<IconProps>) {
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
        <rect x="3" y="4" width="18" height="12.5" rx="2" />
        <path d="M12 16.5v4M8.5 20.5h7" />
      </svg>
    )
  }
}