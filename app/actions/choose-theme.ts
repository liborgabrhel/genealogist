import { redirect } from "remix/response/redirect"
import { createAction } from "remix/router"

import { routes } from "../routes.ts"
import { findReturnAddress } from "../utils/find-return-address.ts"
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