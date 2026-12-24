import { css, type Handle, type RemixNode } from "remix/component"

export function PageHeader(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <header
      mix={css({
        display: "grid",
        position: "relative",
        width: "100%",
        gridTemplateColumns: "1fr auto",
        gridTemplateRows: "auto",
        alignItems: "center",
        justifyItems: "start",
      })}
    >
      {handle.props.children}
    </header>
  )
}