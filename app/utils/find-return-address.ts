import { routes } from "../routes.ts"

/** The page a form was sent from, or the home page when it is not one of ours. */
export function findReturnAddress(request: Request): string {
  const referer = URL.parse(request.headers.get("Referer") ?? "")
  if (referer === null || referer.origin !== new URL(request.url).origin) {
    return routes.home.href()
  }
  return referer.href
}