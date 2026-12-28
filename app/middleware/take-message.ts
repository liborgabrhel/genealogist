import { getContext } from "remix/middleware/async-context"
import { Renderer, type RenderFunction } from "remix/middleware/render"
import { redirect } from "remix/response/redirect"
import { createContextKey, type Middleware } from "remix/router"

import {
  type Message,
  readMessage,
  toAddress,
  toMessageCookie,
} from "../utils/message.ts"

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

/** The message for the form that is being drawn, which stays open after a save. */
export function getFormMessage(): Message | undefined {
  const message = getMessage()
  return message?.isInForm && message.page === toAddress(getContext().url)
    ? message
    : undefined
}

/**
 * Leads to the form a save was going to open when this older address of the same form is drawn before
 * it, by a change of the theme for example. The message stays for that one.
 */
export function followFormMessage(): Response | undefined {
  const message = getMessage()
  if (!message?.isInForm || message.page === undefined) return undefined
  const { url } = getContext()
  const next = URL.parse(message.page, url)
  if (next?.origin !== url.origin || next.pathname !== url.pathname) {
    return undefined
  }
  return next.search === url.search
    ? undefined
    : redirect(toAddress(next), { status: 303 })
}