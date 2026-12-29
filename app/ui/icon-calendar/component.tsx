import { type Handle } from "remix/component"

import { type IconProps } from "../public/icon-props.ts"

/** A page of a calendar, for the events (01e), as decoration in the colour of its surroundings. */
export function IconCalendar(handle: Handle<IconProps>) {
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
        <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
        <path d="M3.5 10h17M8 3v4M16 3v4" />
      </svg>
    )
  }
}