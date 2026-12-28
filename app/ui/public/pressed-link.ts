/*
 * Several links of a page may open one dialog. Which of them did is known only at the press, before the
 * page that comes has replaced them all.
 */

export type Opener = {
  /**
   * What tells the link from the others that lead to the same address: what it does, where it says so,
   * for its text may be another one once the dialog has been saved.
   */
  name: string | null
  /**
   * The id of what gets the focus when the link is gone, where that is not the button to the same
   * dialog. Links that name the same one stand in for each other.
   */
  nextFocusId: string | undefined
}

/** What each address was last opened by, by its path. */
const openers = new Map<string, Opener>()

export const readOpener = (link: HTMLElement): Opener => ({
  name: link.dataset.opener ?? link.textContent,
  nextFocusId: link.dataset.nextFocus,
})

/** Remembers the links that are pressed, from the start of the app on. */
export function rememberPressedLinks(): void {
  document.addEventListener(
    "click",
    ({ target }) => {
      if (!(target instanceof Element)) return
      // A way out of one dialog may lead to another one, which it has not opened.
      const link = target.closest<HTMLAnchorElement>(
        "a[href]:not([data-dialog-close])"
      )
      if (link === null) return
      openers.set(new URL(link.href).pathname, readOpener(link))
    },
    { capture: true }
  )
}

/** The link that was last pressed to get to the path, if any was. */
export const recallOpener = (path: string): Opener | undefined =>
  openers.get(path)