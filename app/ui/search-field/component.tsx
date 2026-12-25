import { css, type Handle } from "remix/component"

import { IconSearch } from "../public/icon-search/component.tsx"
import { IconX } from "../public/icon-x/component.tsx"
import { SearchInput } from "../public/search-input/component.tsx"

type Props = {
  /** The page that is searched, without parameters. */
  action: string
  /** The page with the search given up. The way out shows only when there is a search. */
  clearHref: string
  /** What the field looks for, for a screen reader. */
  label: string
  name: string
  /** The other parameters of the page, which the search keeps. */
  parameters: Record<string, string>
  placeholder: string
  /** What is searched for now. */
  search: string
}

const fieldStyle = css({
  display: "flex",
  alignItems: "center",
  minHeight: "40px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-row)",
  backgroundColor: "var(--bg-canvas)",
  color: "var(--text-primary)",
  "&:has(input:focus-visible)": {
    borderColor: "var(--focus-ring)",
    boxShadow: "0 0 0 3px var(--focus-halo)",
    // Drawn only in forced colours, which leave out the shadow.
    outline: "2px solid transparent",
  },
  "@media (width < 48rem)": { minHeight: "44px" },
})

/* A press on the magnifier, which is only a sign, goes to the field. */
const labelStyle = css({
  display: "flex",
  flex: 1,
  alignItems: "center",
  gap: "10px",
  minWidth: 0,
  paddingLeft: "10px",
  cursor: "text",
  "& > svg": { flex: "none", color: "var(--text-muted)" },
  "@media (width < 48rem)": { paddingLeft: "14px", gap: "14px" },
})

const clearStyle = css({
  display: "inline-flex",
  flex: "none",
  alignItems: "center",
  justifyContent: "center",
  width: "36px",
  height: "38px",
  borderRadius: "var(--radius-row)",
  color: "var(--text-muted)",
  "&:hover": { color: "var(--text-primary)" },
  "@media (width < 48rem)": { width: "44px", height: "42px" },
})

/**
 * The search of a page, which is a form that opens the page with what was typed (02g). With a script
 * it follows the typing, without it Enter sends it.
 */
export function SearchField(handle: Handle<Props>) {
  return () => {
    const { action, clearHref, label, name, parameters } = handle.props
    const { placeholder, search } = handle.props
    return (
      <form
        action={action}
        // Back leaves the list instead of returning the letters before.
        data-rmx-history="replace"
        data-rmx-reset-focus="manual"
        data-rmx-reset-scroll="manual"
        mix={fieldStyle}
        role="search"
      >
        <label mix={labelStyle}>
          <IconSearch />
          <SearchInput
            label={label}
            name={name}
            placeholder={placeholder}
            search={search}
          />
        </label>
        {Object.entries(parameters).map(([parameter, value]) => (
          <input key={parameter} name={parameter} type="hidden" value={value} />
        ))}
        {search !== "" && (
          <a
            aria-label="Zrušit hledání"
            data-gives-search-up=""
            data-rmx-reset-focus="manual"
            href={clearHref}
            mix={clearStyle}
          >
            <IconX />
          </a>
        )}
      </form>
    )
  }
}