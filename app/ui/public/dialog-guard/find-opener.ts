import { type Opener, readOpener } from "../pressed-link.ts"

/**
 * What gets the focus once a dialog is closed: the link it was opened by, or what stands in for it.
 *
 * The link leads to the address of the dialog, whatever parameters it carries, and of several it is the
 * one that was pressed. A gap that was filled in is gone. An empty place in the tree then leaves the focus
 * to the other one, or to the person under it (11w), and any other gap to the button that stays: only gaps
 * carry `data-opener`. A save may have moved the record to another page of the list, and the link with it,
 * and what comes after a deletion is another page. The way out of a dialog that came after this one may
 * lead here too, and so may a link of the page that lies `inert` under that dialog.
 */
export function findOpener(
  pathname: string,
  pressed: Opener | undefined,
  nextFocusId: string | string[] | undefined
): HTMLElement | null {
  const path = CSS.escape(pathname)
  const links = [
    ...document.querySelectorAll<HTMLElement>(
      `a:not([data-dialog-close], [inert] *):is([href="${path}"], [href^="${path}?"])`
    ),
  ]
  const same = links.find((link) => readOpener(link).name === pressed?.name)
  if (same !== undefined) return same
  if (pressed?.nextFocusId !== undefined) {
    const next =
      links.find(
        (link) => readOpener(link).nextFocusId === pressed.nextFocusId
      ) ?? findById(pressed.nextFocusId)
    if (next !== null) return next
  }
  return (
    links.find(({ dataset }) => dataset.opener === undefined) ??
    links[0] ??
    findFirst([nextFocusId ?? []].flat())
  )
}

function findFirst(ids: string[]): HTMLElement | null {
  for (const id of ids) {
    const element = findById(id)
    if (element !== null) return element
  }
  return null
}

function findById(id: string): HTMLElement | null {
  const element = document.getElementById(id)
  return element?.closest("[inert]") ? null : element
}