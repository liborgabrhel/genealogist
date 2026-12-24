import { getContext } from "remix/middleware/async-context"
import { Renderer, type RenderFunction } from "remix/middleware/render"
import { createContextKey, type Middleware } from "remix/router"

import {
  countRecords,
  type RecordCounts,
} from "../data/count-records.server.ts"
import { type AppContext } from "../router.ts"

/** Draws a page once the numbers in its panel are known. */
type RenderPage = (...page: Parameters<RenderFunction>) => Promise<Response>

const recordCountsKey = createContextKey<RecordCounts>()

/**
 * Reads the numbers of the panel whenever a page is drawn. An answer that is no page, such as each
 * photo of a grid, does not ask the database for them.
 */
export function countForPanel(): Middleware<{
  key: typeof Renderer
  value: RenderPage
  property: "render"
}> {
  return (context, next) => {
    // The middleware above this one has already put the database and `render` there.
    const { database } = context as unknown as AppContext
    const render = context.get(Renderer) as RenderFunction

    const renderPage: RenderPage = async (node, init) => {
      context.set(recordCountsKey, await countRecords(database))
      return render(node, init)
    }
    context.set(Renderer, renderPage, { property: "render" })
    return next()
  }
}

/** The numbers for the page that is being drawn. */
export function getRecordCounts(): RecordCounts {
  const recordCounts = getContext().get(recordCountsKey)
  if (recordCounts === undefined) {
    throw new Error("countForPanel() must run before a page is drawn.")
  }
  return recordCounts
}