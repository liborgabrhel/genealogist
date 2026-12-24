import { css, type Handle } from "remix/component"
import { getContext } from "remix/middleware/async-context"

import { routes } from "../../routes.ts"
import { readTheme } from "../../utils/theme.ts"
import { IconMoon } from "../icon-moon/component.tsx"
import { IconSun } from "../icon-sun/component.tsx"

const THEMES = [
  { Icon: IconSun, label: "Světlý motiv", theme: "light" },
  { Icon: IconMoon, label: "Tmavý motiv", theme: "dark" },
] as const

const switchStyle = css({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "0 var(--space-2)",
  color: "var(--text-secondary)",
})

const buttonsStyle = css({
  display: "flex",
  padding: "2px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-round)",
  backgroundColor: "var(--bg-canvas)",
})

/*
 * The theme on the screen is lit, the system's too. The server does not know that one, so each
 * button holds its look for both themes.
 */
const buttonStyle = css({
  display: "grid",
  placeItems: "center",
  width: "30px",
  height: "24px",
  padding: 0,
  border: 0,
  borderRadius: "var(--radius-round)",
  cursor: "pointer",
  '&[data-theme="light"]': {
    backgroundColor: "light-dark(var(--bg-surface-raised), transparent)",
    boxShadow: "var(--elev-1)",
    color: "light-dark(var(--text-primary), var(--text-muted))",
  },
  '&[data-theme="dark"]': {
    backgroundColor: "light-dark(transparent, var(--bg-surface-raised))",
    color: "light-dark(var(--text-muted), var(--text-primary))",
  },
})

/**
 * Chooses the theme. The chosen button is pressed, and pressing it again lets go of the choice, so
 * the pages follow the system.
 */
export function ThemeSwitch(handle: Handle) {
  const labelId = `theme-switch-${handle.id}`

  return () => {
    const chosen = readTheme(getContext().request)
    return (
      <form
        method="post"
        action={routes.chooseTheme.href()}
        // The page stays as it is, only in other colours, and Back leads to the one before it.
        data-rmx-history="replace"
        data-rmx-reset-focus="manual"
        data-rmx-reset-scroll="manual"
        mix={switchStyle}
      >
        <span id={labelId}>Motiv</span>
        <div role="group" aria-labelledby={labelId} mix={buttonsStyle}>
          {THEMES.map(({ Icon, label, theme }) => (
            <button
              key={theme}
              type="submit"
              name="theme"
              value={theme === chosen ? "system" : theme}
              aria-label={label}
              aria-pressed={theme === chosen}
              data-theme={theme}
              mix={buttonStyle}
            >
              <Icon />
            </button>
          ))}
        </div>
      </form>
    )
  }
}