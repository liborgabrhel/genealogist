import { css, type Handle } from "remix/component"
import { getContext } from "remix/middleware/async-context"

import { routes } from "../../routes.ts"
import { readTheme } from "../../utils/theme.ts"
import { IconMonitor } from "../icon-monitor/component.tsx"
import { IconMoon } from "../icon-moon/component.tsx"
import { IconSun } from "../icon-sun/component.tsx"

const CHOICES = [
  { Icon: IconSun, label: "Světlý motiv", name: "Světlý", theme: "light" },
  { Icon: IconMoon, label: "Tmavý motiv", name: "Tmavý", theme: "dark" },
  {
    Icon: IconMonitor,
    label: "Motiv podle systému",
    name: "Podle systému",
    theme: "system",
  },
] as const

const switchStyle = css({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "var(--space-2)",
  padding: "0 var(--space-2)",
  color: "var(--text-secondary)",
  font: "var(--type-hint)",
})

const wordsStyle = css({
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
})

const chosenNameStyle = css({
  color: "var(--text-muted)",
  font: "var(--type-detail)",
})

const buttonsStyle = css({
  display: "flex",
  flex: "none",
  padding: "2px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-round)",
  backgroundColor: "var(--bg-canvas)",
})

/* The states stand in the order in which a later one wins. */
const buttonStyle = css({
  display: "grid",
  placeItems: "center",
  width: "30px",
  height: "30px",
  padding: 0,
  border: 0,
  borderRadius: "var(--radius-round)",
  backgroundColor: "transparent",
  color: "var(--text-muted)",
  cursor: "pointer",
  "@media (width < 48rem)": { width: "44px", height: "44px" },
  "&:hover": {
    backgroundColor: "var(--bg-subtle)",
    color: "var(--text-primary)",
  },
  '&:active, &[aria-pressed="true"]': {
    backgroundColor: "var(--accent-subtle)",
    color: "var(--accent-text)",
  },
  '&[aria-pressed="true"]': { cursor: "default" },
})

/**
 * Chooses the theme: light, dark, or the system's, which holds until somebody chooses. What is
 * chosen is lit and named, not the theme on the screen, which the system's may look the same as
 * (02e).
 */
export function ThemeSwitch(handle: Handle) {
  const labelId = `theme-switch-${handle.id}`

  return () => {
    const chosen = readTheme(getContext().request) ?? "system"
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
        <div mix={wordsStyle}>
          <span id={labelId}>Motiv</span>
          <span mix={chosenNameStyle}>
            {CHOICES.find(({ theme }) => theme === chosen)?.name}
          </span>
        </div>
        <div role="group" aria-labelledby={labelId} mix={buttonsStyle}>
          {CHOICES.map(({ Icon, label, theme }) => (
            <button
              key={theme}
              type="submit"
              name="theme"
              value={theme}
              aria-label={label}
              // Not `disabled` when chosen, which would take the focus from it.
              aria-pressed={theme === chosen}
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