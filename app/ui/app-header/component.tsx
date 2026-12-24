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
        padding: "20px 24px",
        backgroundColor: "var(--bg-surface)",
        borderBottom: "1px solid var(--border-default)",
        zIndex: 2,
      })}
    >
      <h1>Genealogist</h1>
    </header>
  )
}