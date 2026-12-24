import { redirect } from "remix/response/redirect"
import { createAction } from "remix/router"

import { routes } from "../routes.ts"
import { isTheme, toThemeCookie } from "../utils/theme.ts"

/** Keeps the chosen `theme`, or follows the `system` again, and returns to the page it came from. */
export const chooseTheme = createAction(routes.chooseTheme, (context) => {
  const theme = context.formData.get("theme")
  if (!isTheme(theme) && theme !== "system") {
    return new Response("Unknown theme", { status: 400 })
  }

  return redirect(findReturnAddress(context.request), {
    headers: {
      "Set-Cookie": toThemeCookie(isTheme(theme) ? theme : undefined),
    },
    status: 303,
  })
})

/** The page the form was sent from, or the home page when it is not one of ours. */
function findReturnAddress(request: Request): string {
  const referer = URL.parse(request.headers.get("Referer") ?? "")
  if (referer === null || referer.origin !== new URL(request.url).origin) {
    return routes.home.href()
  }
  return referer.href
}