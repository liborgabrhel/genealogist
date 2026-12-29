import { type Handle, type RemixNode } from "remix/component"
import { ImportMap } from "remix/component/server"
import { getContext } from "remix/middleware/async-context"

import { getPageAssets } from "../assets.ts"
import { APP_BODY_ID, AppBody } from "../ui/app-body/component.tsx"
import { AppMessages } from "../ui/app-messages/component.tsx"
import { AppPanel } from "../ui/app-panel/component.tsx"
import { DIALOG_ID } from "../ui/dialog/component.tsx"
import { SkipLink } from "../ui/skip-link/component.tsx"
import { PRELOADED_FONTS } from "../utils/preload-fonts.ts"
import { readTheme } from "../utils/theme.ts"

type Props = {
  children: RemixNode
  /** A `Dialog` over the page, which then only shows through. */
  dialog?: RemixNode
  /** The page has a `FormBeside`, which says by itself what it has saved. */
  hasForm?: boolean
  /** The page's own path, when a dialog over it has one in another part of the app. */
  path?: string
  /** The page's own name; the app's name precedes it. */
  title: string
}

/**
 * Fades a page the browser loads by itself, without the script; `fade-page.ts` does it for any other.
 * `motion.css` has the look of both. The theme takes the short length here, because the browser
 * cannot tell it from another page.
 */
const FADE_BY_BROWSER =
  "@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto } }"

/** Spread, because Remix does not know the attribute. */
const RENDER_BLOCKING = { blocking: "render" }

/** The HTML shell of every page. */
export function Document(handle: Handle<Props>) {
  return () => {
    const { request, url } = getContext()
    const { children, dialog, hasForm = false, title } = handle.props
    const { path = url.pathname } = handle.props
    const { scriptEntry, stylesheetHref } = getPageAssets()
    const theme = readTheme(request)
    const hasDialog = dialog !== undefined
    // The answer to a form is the same page with its errors, and those come at once (10d). So does the
    // page after it, because the browser wants the rule on both.
    const isFormBack = request.method !== "GET"

    return (
      <html lang="cs">
        <head>
          <meta charSet="utf-8" />
          {/* Before the styles, so the page is never painted in the other theme. */}
          <meta name="color-scheme" content={theme ?? "light dark"} />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{`Genealogist | ${title}`}</title>
          {PRELOADED_FONTS.map((href) => (
            <link
              key={href}
              rel="preload"
              as="font"
              type="font/woff2"
              href={href}
              crossOrigin="anonymous"
            />
          ))}
          <link rel="stylesheet" href={stylesheetHref} />
          {/* Here, because the browser may look for it before the stylesheet has come. */}
          {!isFormBack && <style>{FADE_BY_BROWSER}</style>}
          {/* Without it the old page would fade into one that has only begun to arrive. */}
          <link
            rel="expect"
            href={`#${hasDialog ? DIALOG_ID : APP_BODY_ID}`}
            {...RENDER_BLOCKING}
          />
          <link rel="icon" href="/favicon.ico" sizes="48x48" />
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
          <ImportMap value={scriptEntry.importMap} />
          {scriptEntry.preloads.map((href) => (
            <link key={href} rel="modulepreload" href={href} />
          ))}
          <script type="module" src={scriptEntry.href}></script>
        </head>
        <body>
          <SkipLink inert={hasDialog} />
          {/* Early on, so that a keyboard reaches a message before it leaves. */}
          <AppMessages hasForm={hasDialog || hasForm} />
          <AppPanel inert={hasDialog} path={path} />
          <AppBody inert={hasDialog}>{children}</AppBody>
          {dialog}
        </body>
      </html>
    )
  }
}