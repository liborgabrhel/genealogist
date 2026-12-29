import { type Handle, type RemixNode } from "remix/component"

type Props = {
  children: RemixNode
  /** Where the form leads when it is closed. */
  closeHref: string
  /** The id of its title, by which the surface around it is named. */
  titleId: string
}

export type FormSurfaceContext = { closeHref: string; titleId: string }

/**
 * What the header, the title and the footer of a form know of where it stands: over a page in a `Dialog`, or
 * beside what the page shows in a `FormBeside`.
 */
export function FormSurface(handle: Handle<Props, FormSurfaceContext>) {
  return () => {
    const { children, closeHref, titleId } = handle.props
    handle.context.set({ closeHref, titleId })
    return <>{children}</>
  }
}