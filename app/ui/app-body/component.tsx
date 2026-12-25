import { css, type Handle, type RemixNode } from "remix/component"

/** What the first paint of a page waits for. */
export const APP_BODY_ID = "app-body"

type Props = {
  children: RemixNode
  /** A dialog lies over the page. */
  inert?: boolean
}

/** The page beside the panel. */
export function AppBody(handle: Handle<Props>) {
  return () => (
    <main
      id={APP_BODY_ID}
      inert={handle.props.inert}
      mix={css({ minWidth: 0 })}
    >
      {handle.props.children}
    </main>
  )
}