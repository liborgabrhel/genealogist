import { css } from "remix/component"

export function AppFooter() {
  return () => (
    <footer
      mix={css({
        gridArea: "app-footer",
        display: "grid",
        padding: "20px 24px",
      })}
    >
      <p>© 2025</p>
    </footer>
  )
}