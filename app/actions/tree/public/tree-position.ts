/*
 * Where the tree is in its canvas (11q). The canvas is as high as the tree at 100 %, but not higher than the
 * window. A larger tree is scrolled. A smaller one stands in the middle by its height, and by its width with
 * the person it is around as near the middle as its edges let it (11p, 11z).
 *
 * It is counted from the sizes the layout gave and not from what the browser measures, because Safari
 * measures an element under `zoom` in another way than the others.
 */

/** In the tree at 100 %, from its top left corner. Or in the canvas, from the corner that is seen. */
export type Point = { left: number; top: number }

/** How large the tree is at 100 %. */
export type TreeSize = { width: number; height: number }

/** How far the canvas is scrolled, and how large the tree in it is. */
export type View = Point & { scale: number }

/** How much of the tree is seen at once, how large the whole of it is and where the person it is around. */
export type Canvas = {
  anchor: Point
  height: number
  size: TreeSize
  width: number
}

/** The point of the tree that is seen at a place of the canvas. */
export function findPoint(canvas: Canvas, view: View, place: Point): Point {
  const margin = measureMargin(canvas, view.scale)
  return {
    left: (view.left + place.left - margin.left) / view.scale,
    top: (view.top + place.top - margin.top) / view.scale,
  }
}

/** The place of the canvas where a point of the tree is seen. */
export function findPlace(canvas: Canvas, view: View, point: Point): Point {
  const margin = measureMargin(canvas, view.scale)
  return {
    left: margin.left + point.left * view.scale - view.left,
    top: margin.top + point.top * view.scale - view.top,
  }
}

/** The view with the point at the place, or as near as the edges of the tree let it. */
export function viewPoint(
  canvas: Canvas,
  scale: number,
  point: Point,
  place: Point
): View {
  const margin = measureMargin(canvas, scale)
  return limitView(canvas, {
    left: margin.left + point.left * scale - place.left,
    top: margin.top + point.top * scale - place.top,
    scale,
  })
}

/** The nearest view the canvas can be scrolled to. */
export function limitView({ height, size, width }: Canvas, view: View): View {
  const { left, scale, top } = view
  return {
    left: limit(left, size.width * scale - width),
    top: limit(top, size.height * scale - height),
    scale,
  }
}

/** Some of the tree at this scale is out of the canvas. */
export const isLargerThan = (
  { height, size, width }: Omit<Canvas, "anchor">,
  scale: number
) => size.width * scale > width + 1 || size.height * scale > height + 1

/**
 * The empty space on the left and over a tree that does not fill the canvas. `--tree-left` in
 * `tree-canvas.tsx` counts the left one the same.
 */
export const measureMargin = (
  { anchor, height, size, width }: Canvas,
  scale: number
): Point => ({
  left: limit(width / 2 - anchor.left * scale, width - size.width * scale),
  top: Math.max(0, (height - size.height * scale) / 2),
})

const limit = (value: number, most: number) =>
  Math.max(0, Math.min(value, most))