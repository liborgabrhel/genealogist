import { css } from "remix/component"

export function AppFooter() {
  return () => (
    <footer
      mix={css({
        gridArea: "app-footer",
        display: "grid",
        padding: "var(--space-4) var(--space-6)",
      })}
    >
      <p>© 2025</p>
    </footer>
  )
}