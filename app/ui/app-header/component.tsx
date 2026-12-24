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
        backgroundColor: "var(--background-color)",
        boxShadow: "0 0 4px 2px var(--box-shadow-color)",
        zIndex: 2,
      })}
    >
      <h1>Genealogist</h1>
    </header>
  )
}