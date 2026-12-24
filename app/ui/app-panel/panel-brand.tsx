import { css } from "remix/component"

const brandStyle = css({
  display: "flex",
  alignItems: "center",
  gap: "var(--space-3)",
  padding: "0 var(--space-2)",
  font: "var(--type-mark)",
})

const markStyle = css({
  flex: "none",
  "& [data-ground]": { fill: "var(--accent-solid)" },
  "& [data-parent]": { fill: "var(--text-inverse)" },
  "& [data-child]": { fill: "var(--accent-line)" },
  "& [data-line]": { fill: "none", stroke: "var(--text-inverse)" },
})

/** The app's mark (01g) with its name. */
export function PanelBrand() {
  return () => (
    <div mix={brandStyle}>
      <svg
        aria-hidden="true"
        focusable="false"
        height="30"
        viewBox="0 0 32 32"
        width="30"
        mix={markStyle}
      >
        <rect data-ground="" width="32" height="32" rx="7" />
        <path data-line="" d="M13 11h7M16 11v9" stroke-width="2.5" />
        <rect data-parent="" x="6" y="7" width="8" height="8" rx="1.5" />
        <circle data-parent="" cx="22" cy="11" r="4.25" />
        <rect data-child="" x="11.5" y="18" width="9" height="8" rx="2.5" />
      </svg>
      Genealogist
    </div>
  )
}