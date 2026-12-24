import { css, type Handle, type RemixNode } from "remix/component"

/** The page beside the panel. */
export function AppBody(handle: Handle<{ children: RemixNode }>) {
  return () => <main mix={css({ minWidth: 0 })}>{handle.props.children}</main>
}