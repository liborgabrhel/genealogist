import { type Handle, type RemixNode } from "remix/component"
import { ImportMap } from "remix/component/server"
import { getContext } from "remix/middleware/async-context"

import { getPageAssets } from "../assets.ts"
import { AppBody } from "../ui/app-body/component.tsx"
import { AppFooter } from "../ui/app-footer/component.tsx"
import { AppHeader } from "../ui/app-header/component.tsx"
import { PRELOADED_FONTS } from "../utils/preload-fonts.ts"
import { readTheme } from "../utils/theme.ts"

type Props = {
  children: RemixNode
  /** The page's own name; the app's name precedes it. */
  title?: string
}

/** The HTML shell of every page. */
export function Document(handle: Handle<Props>) {
  return () => {
    const { children, title } = handle.props
    const { scriptEntry, stylesheetHref } = getPageAssets()
    const theme = readTheme(getContext().request)

    return (
      <html lang="cs">
        <head>
          <meta charSet="utf-8" />
          {/* Before the styles, so the page is never painted in the other theme. */}
          <meta name="color-scheme" content={theme ?? "light dark"} />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{title ? `Genealogist | ${title}` : "Genealogist"}</title>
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
          <AppHeader />
          <AppBody>{children}</AppBody>
          <AppFooter />
        </body>
      </html>
    )
  }
}