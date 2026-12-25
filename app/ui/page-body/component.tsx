import { css, type Handle, type RemixNode } from "remix/component"

export function PageBody(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <section
      mix={css({
        display: "grid",
        position: "relative",
        gridAutoFlow: "row",
        gridAutoRows: "auto",
        alignItems: "start",
        justifyItems: "start",
        width: "100%",
        padding: "var(--space-6)",
        "@media (width < 48rem)": { paddingInline: "var(--space-4)" },
      })}
    >
      {handle.props.children}
    </section>
  )
}