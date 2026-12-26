import { Cookie } from "remix/headers"

import {
  LARGEST_SCALE,
  SMALLEST_SCALE,
  TREE_SCALE_COOKIE,
} from "./public/tree-scale.ts"

/** The scale the tree was left in by the browser that asks, 1 when it says none we know. */
export function readTreeScale(request: Request): number {
  const value = Cookie.from(request.headers.get("Cookie")).get(
    TREE_SCALE_COOKIE
  )
  const scale = Number(value ?? 1)
  return scale >= SMALLEST_SCALE && scale <= LARGEST_SCALE ? scale : 1
}