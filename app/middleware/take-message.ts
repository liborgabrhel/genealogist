import { getContext } from "remix/middleware/async-context"
import { Renderer, type RenderFunction } from "remix/middleware/render"
import { createContextKey, type Middleware } from "remix/router"

import { type Message, readMessage, toMessageCookie } from "../utils/message.ts"

const messageKey = createContextKey<Message | undefined>(undefined)

/**
 * Hands the message the last action left to the first page that is drawn, which forgets it. An
 * answer that is no page, such as a photo, leaves it for the page.
 */
export function takeMessage(): Middleware {
  return (context, next) => {
    const message = readMessage(context.request)
    if (message === undefined) return next()

    context.set(messageKey, message)
    // `render()` above this one has already put it there.
    const render = context.get(Renderer) as RenderFunction
    const renderPage = async (...page: Parameters<RenderFunction>) => {
      const response = await render(...page)
      response.headers.append("Set-Cookie", toMessageCookie(undefined))
      return response
    }
    context.set(Renderer, renderPage, { property: "render" })
    return next()
  }
}

/** The message for the page that is being drawn. */
export function getMessage(): Message | undefined {
  return getContext().get(messageKey)
}