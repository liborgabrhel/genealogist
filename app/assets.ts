import { fileURLToPath } from "node:url"

import {
  type AssetServer,
  createAssetServer,
  type ScriptEntry,
} from "remix/assets"
import { componentHmr } from "remix/component-hmr/assets"
import { getContext } from "remix/middleware/async-context"
import { createContextKey, type Middleware } from "remix/router"

const ROOT_DIR = fileURLToPath(new URL("..", import.meta.url))

/** What every page links to in its head. */
type PageAssets = {
  scriptEntry: ScriptEntry
  stylesheetHref: string
}

const pageAssetsKey = createContextKey<PageAssets>()

/** Compiles and serves the browser's modules and stylesheets: whatever lies in a `public/` folder of `app/`. */
export function createAssets(nodeEnv: string | undefined): AssetServer {
  const isDevelopment = nodeEnv === "development"
  const isHmr = isDevelopment && process.env.REMIX_NODE_HMR === "1"

  return createAssetServer({
    basePath: "/assets",
    rootDir: ROOT_DIR,
    allowFiles: ["app/routes.ts", "app/**/public/**"],
    allowPackages: ["remix"],
    denyFiles: ["**/*.server.*", "app/**/*.test.*"],
    sourceMaps: isDevelopment ? "external" : undefined,
    minify: !isDevelopment,
    fingerprint: nodeEnv === "production",
    watch: isDevelopment,
    hmr: isHmr
      ? {
          channel: async () =>
            (await import("remix/node-hmr/runtime")).createBrowserHmrChannel(),
          moduleImporter: "remix/multiple-import-maps-polyfill",
        }
      : undefined,
    scripts: { loaders: isHmr ? [componentHmr()] : undefined },
  })
}

/** Answers requests for assets and hands the pages the addresses of theirs. */
export function serveAssets(assets: AssetServer): Middleware {
  return async (context, next) => {
    const asset = await assets.fetch(context.request)
    if (asset !== null) return asset

    context.set(pageAssetsKey, {
      scriptEntry: await assets.getScriptEntry("app/actions/public/entry.ts"),
      stylesheetHref: await assets.getHref(
        "app/actions/public/styles/global.css"
      ),
    })
    return next()
  }
}

/** The assets of the page being drawn. */
export function getPageAssets(): PageAssets {
  const pageAssets = getContext().get(pageAssetsKey)
  if (pageAssets === undefined) {
    throw new Error("serveAssets() must run before a page is drawn.")
  }
  return pageAssets
}