import { css, type Handle, type RemixNode } from "remix/component"

export function Page(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <section
      mix={css({
        display: "grid",
        position: "relative",
        width: "100%",
        gridAutoFlow: "row",
        gridAutoRows: "min-content",
        alignItems: "start",
        rowGap: "var(--space-8)",
      })}
    >
      {handle.props.children}
    </section>
  )
}