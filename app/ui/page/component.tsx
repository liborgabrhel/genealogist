import { css, type Handle, type RemixNode } from "remix/component"

export function Page(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <section
      mix={css({
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr)",
      })}
    >
      {handle.props.children}
    </section>
  )
}