import { css, type Handle, type RemixNode } from "remix/component"

export function AppBody(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <main
      mix={css({
        gridArea: "app-body",
        display: "grid",
        position: "relative",
        width: "100%",
        minHeight: "100dvh",
        gridTemplateColumns: "1fr",
        justifyContent: "center",
        justifyItems: "center",
        padding: "var(--space-8) var(--space-6)",
      })}
    >
      {handle.props.children}
    </main>
  )
}