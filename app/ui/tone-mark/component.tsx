import { css, type Handle } from "remix/component"

import { IconCheck } from "../public/icon-check/component.tsx"

type Props = { tone: "success" | "info" | "danger" }

const markStyle = css({
  display: "grid",
  flex: "none",
  placeItems: "center",
  width: "22px",
  height: "22px",
  borderRadius: "var(--radius-round)",
  backgroundColor: "var(--mark-fill)",
  color: "var(--text-inverse)",
  font: "var(--type-button-small)",
  '&[data-tone="success"]': { "--mark-fill": "var(--success)" },
  '&[data-tone="info"]': { "--mark-fill": "var(--info)" },
  '&[data-tone="danger"]': { "--mark-fill": "var(--danger)" },
})

/** What a message starts with: a tick, or an exclamation mark when something failed (02d, 10c). */
export function ToneMark(handle: Handle<Props>) {
  return () => {
    const { tone } = handle.props
    return (
      <span aria-hidden="true" data-tone={tone} mix={markStyle}>
        {tone === "danger" ? "!" : <IconCheck size={14} />}
      </span>
    )
  }
}