import { css, type Handle, type RemixNode } from "remix/component"

/** What the first paint of a page waits for. */
export const APP_BODY_ID = "app-body"

/** The page beside the panel. */
export function AppBody(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <main id={APP_BODY_ID} mix={css({ minWidth: 0 })}>
      {handle.props.children}
    </main>
  )
}