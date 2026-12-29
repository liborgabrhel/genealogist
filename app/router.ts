import { fileURLToPath } from "node:url"

import { type AssetServer } from "remix/assets"
import { type Database } from "remix/data-table"
import { asyncContext } from "remix/middleware/async-context"
import { cop } from "remix/middleware/cop"
import { formData } from "remix/middleware/form-data"
import { logger } from "remix/middleware/logger"
import { render } from "remix/middleware/render"
import { staticFiles } from "remix/middleware/static"
import { createRouter, type MiddlewareContext } from "remix/router"

import homeController from "./actions/controller.tsx"
import { renderNotFound } from "./actions/error-page.tsx"
import eventsController from "./actions/events/controller.tsx"
import personsController from "./actions/persons/controller.tsx"
import photosController from "./actions/photos/controller.tsx"
import resourcesController from "./actions/resources/controller.ts"
import treeController from "./actions/tree/controller.tsx"
import { serveAssets } from "./assets.ts"
import { answerErrors } from "./middleware/answer-errors.tsx"
import { answerFormOnce } from "./middleware/answer-form-once.ts"
import { countForPanel } from "./middleware/count-for-panel.ts"
import { loadDatabase } from "./middleware/database.ts"
import { refuseForms } from "./middleware/refuse-forms.ts"
import { takeMessage } from "./middleware/take-message.ts"
import { routes } from "./routes.ts"

const PUBLIC_DIR = fileURLToPath(new URL("../public", import.meta.url))

/** The largest photo the app takes; the form parser would stop at 2 MiB. */
const MAX_FILE_SIZE = 50 * 1024 * 1024

/** The context every action sees. */
export type AppContext = MiddlewareContext<
  [
    ReturnType<typeof loadDatabase>,
    ReturnType<typeof countForPanel>,
    ReturnType<typeof formData>,
  ]
>

declare module "remix" {
  // oxlint-disable-next-line typescript/consistent-type-definitions -- a type cannot merge into the one of the library
  interface RouterTypes {
    context: AppContext
  }
}

type Dependencies = {
  assets: AssetServer
  database: Database
  databaseName: string
  isDevelopment: boolean
  isLogging: boolean
}

export function createAppRouter(dependencies: Dependencies) {
  const { assets, database, databaseName, isDevelopment, isLogging } =
    dependencies

  const router = createRouter({
    defaultHandler: renderNotFound,
    /*
     * The order matters: `cop()` refuses a form sent from another site before its body is read,
     * files are answered before anything a page needs, `takeMessage()` and `countForPanel()` wrap
     * what `render()` installs, `answerErrors()` stands between them because its page has a message
     * but counts nothing, `refuseForms()` answers what `formData()` throws below it, and
     * `answerFormOnce()` reads what it has parsed.
     */
    middleware: [
      ...(isLogging ? [logger()] : []),
      cop(),
      staticFiles(PUBLIC_DIR, {
        cacheControl: "public, max-age=3600",
        index: false,
      }),
      serveAssets(assets),
      loadDatabase(database),
      asyncContext(),
      render({ assets }),
      takeMessage(),
      answerErrors({ databaseName, isDevelopment }),
      countForPanel(database),
      refuseForms(MAX_FILE_SIZE),
      formData({ maxFiles: 1, maxFileSize: MAX_FILE_SIZE }),
      answerFormOnce(database),
    ],
  })

  router.map(routes, homeController)
  router.map(routes.tree, treeController)
  router.map(routes.persons, personsController)
  router.map(routes.events, eventsController)
  router.map(routes.photos, photosController)
  router.map(routes.resources, resourcesController)

  return router
}