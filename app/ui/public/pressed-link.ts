/*
 * Several links of a page may open one dialog. Which of them did is known only at the press, before the
 * page that comes has replaced them all.
 */

let pressedLink: { path: string; text: string | null } | undefined

const toPath = (link: HTMLAnchorElement) => new URL(link.href).pathname

/** Remembers the last link that was pressed, from the start of the app on. */
export function rememberPressedLinks(): void {
  document.addEventListener(
    "click",
    ({ target }) => {
      if (!(target instanceof Element)) return
      const link = target.closest<HTMLAnchorElement>("a[href]")
      if (link === null) return
      pressedLink = { path: toPath(link), text: link.textContent }
    },
    { capture: true }
  )
}

/** What the link said that led to the path, when it was the last one pressed. */
export function readPressedText(path: string): string | null {
  return pressedLink?.path === path ? pressedLink.text : null
}