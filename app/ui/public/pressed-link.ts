/*
 * Several links of a page may open one dialog. Which of them did is known only at the press, before the
 * page that comes has replaced them all.
 */

/** What each address was last opened by, by its path. */
const openerNames = new Map<string, string | null>()

/**
 * What tells a link from the others that lead to the same address: what it does, where it says so, for
 * its text may be another one once the dialog has been saved.
 */
export const readOpenerName = (link: HTMLElement): string | null =>
  link.dataset.opener ?? link.textContent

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
      openerNames.set(new URL(link.href).pathname, readOpenerName(link))
    },
    { capture: true }
  )
}

/** The name of the link that was last pressed to get to the path. */
export function recallOpenerName(path: string): string | null {
  return openerNames.get(path) ?? null
}