import { css } from "remix/component"

export function AppHeader() {
  return () => (
    <header
      mix={css({
        gridArea: "app-header",
        display: "grid",
        position: "sticky",
        top: 0,
        width: "100%",
        padding: "var(--space-4) var(--space-6)",
        backgroundColor: "var(--bg-surface)",
        borderBottom: "1px solid var(--border-default)",
        zIndex: 2,
      })}
    >
      <h1>Genealogist</h1>
    </header>
  )
}