import {
  detectMultipleImportMapSupport,
  importModule,
  preloadShim,
} from "remix/multiple-import-maps-polyfill"
import { defaultResolveFrame, run } from "remix/component"

import { rememberPressedLinks } from "../../ui/public/pressed-link.ts"
import { fadePage } from "./fade-page.ts"
import { fetchPage } from "./fetch-page.ts"

rememberPressedLinks()

const app = run({
  resolveFrame: (src, options) =>
    defaultResolveFrame(src, options, {
      commit: fadePage(src, options),
      fetch: fetchPage,
    }),
  async loadModule(moduleUrl, exportName) {
    let mod = await importModule(moduleUrl)
    let Component = mod[exportName]
    if (typeof Component !== "function") {
      throw new Error(`Unknown component: ${moduleUrl}#${exportName}`)
    }
    return Component
  },
  async processClientEntryPreloads(preloads) {
    if (await detectMultipleImportMapSupport()) return preloads

    preloadShim(preloads)
    return []
  },
})

if (import.meta.hot) {
  import.meta.hot.on("server:update", async () => {
    try {
      await app.ready()
      await app.frames.top.reload()
    } catch (error) {
      console.error("Error reloading top frame on server update", error)
    }
  })
}