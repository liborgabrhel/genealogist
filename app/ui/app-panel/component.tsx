import { css, type Handle } from "remix/component"

import { getRecordCounts } from "../../middleware/count-for-panel.ts"
import { routes } from "../../routes.ts"
import { IconCalendar } from "../icon-calendar/component.tsx"
import { IconHouse } from "../icon-house/component.tsx"
import { IconImage } from "../icon-image/component.tsx"
import { IconTree } from "../icon-tree/component.tsx"
import { IconUsers } from "../icon-users/component.tsx"
import { PanelBrand } from "./panel-brand.tsx"
import { PanelGroup } from "./panel-group.tsx"
import { PanelItem } from "./panel-item.tsx"
import { ThemeSwitch } from "./theme-switch.tsx"

const panelStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-6)",
  padding: "var(--space-4) var(--space-3)",
  backgroundColor: "var(--bg-surface)",
  borderBottom: "1px solid var(--border-default)",
  "@media (width >= 48rem)": {
    position: "sticky",
    top: 0,
    height: "100dvh",
    overflowY: "auto",
    borderRight: "1px solid var(--border-default)",
    borderBottom: 0,
  },
})

const navStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-6)",
  // Leaves the switch at the foot of the panel.
  flexGrow: 1,
})

type Props = {
  inert?: boolean
  /** Where the page is, by which its part is marked. */
  path: string
}

/** What stands beside every page: the parts of the archive that have one, and the theme (02e). */
export function AppPanel(handle: Handle<Props>) {
  return () => {
    const { inert, path } = handle.props
    const counts = getRecordCounts()
    return (
      <aside aria-label="Panel aplikace" inert={inert} mix={panelStyle}>
        <PanelBrand />
        <nav aria-label="Části archivu" mix={navStyle}>
          <PanelGroup label="Archiv">
            <PanelItem href={routes.home.href()} path={path}>
              <IconHouse />
              Přehled
            </PanelItem>
            <PanelItem href={routes.tree.open.href()} path={path}>
              <IconTree />
              Rodokmen
            </PanelItem>
            <PanelItem
              count={counts?.persons}
              href={routes.persons.index.href()}
              path={path}
            >
              <IconUsers />
              Osoby
            </PanelItem>
            <PanelItem
              count={counts?.events}
              href={routes.events.index.href()}
              path={path}
            >
              <IconCalendar />
              Události
            </PanelItem>
          </PanelGroup>
          <PanelGroup label="Materiál">
            <PanelItem
              count={counts?.photos}
              href={routes.photos.index.href()}
              path={path}
            >
              <IconImage />
              Fotky
            </PanelItem>
          </PanelGroup>
        </nav>
        <ThemeSwitch />
      </aside>
    )
  }
}