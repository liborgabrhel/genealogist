import { css, type Handle, type Props as ElementProps } from "remix/component"

import { choiceStyle } from "../choice-style.ts"

const trackStyle = css({
  display: "grid",
  flex: "none",
  alignItems: "center",
  width: "38px",
  height: "22px",
  margin: 0,
  padding: "1px",
  // Seen only in forced colours, which leave out the backgrounds.
  border: "1px solid transparent",
  borderRadius: "var(--radius-round)",
  appearance: "none",
  backgroundColor: "var(--border-default)",
  cursor: "inherit",
  "&::before": {
    content: '""',
    width: "18px",
    height: "18px",
    borderRadius: "var(--radius-round)",
    backgroundColor: "var(--bg-surface)",
    boxShadow: "var(--elev-1)",
  },
  "&:checked": { backgroundColor: "var(--accent-solid)" },
  "&:checked::before": { translate: "16px" },
  "&:disabled": { opacity: 0.5 },
  "@media (forced-colors: active)": {
    "&::before": { backgroundColor: "ButtonText" },
  },
  "@media (prefers-reduced-motion: no-preference)": {
    transition: "background-color var(--motion-short) var(--ease-change)",
    "&::before": {
      transition: "translate var(--motion-short) var(--ease-change)",
    },
  },
})

/** Something that is on or off (02a), named by its children. It is sent as a checkbox is. */
export function Switch(
  handle: Handle<Omit<ElementProps<"input">, "class" | "mix" | "role" | "type">>
) {
  return () => {
    const { children, ...attributes } = handle.props
    return (
      <label mix={choiceStyle}>
        <input {...attributes} mix={trackStyle} role="switch" type="checkbox" />
        {children}
      </label>
    )
  }
}