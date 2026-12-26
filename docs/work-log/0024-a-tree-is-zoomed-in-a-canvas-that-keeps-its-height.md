# 0024. A tree is zoomed in a canvas that keeps its height, and the wheel stays with the page

- Date: 2026-12-26
- Issues: #41, #123

## Context

A tree is wider than the window from the first siblings on, and it only scrolled sideways. The issue asked for
a drag, a wheel that zooms and buttons. The panel beside the tree is often longer than the window, though, and
people reach its end by turning the wheel over the tree (log 0023). Every node leads to another tree, so
whatever is set for one has to hold for the next.

## Outcome

**The canvas has the height of the tree at 100 %, whatever the scale** (11q). Nothing on the page moves when the
tree is zoomed. At 100 % the tree therefore moves only sideways, and up and down once it is larger.

**The wheel alone scrolls the page.** It zooms with Ctrl or ⌘, which is also what a pinch on a touchpad sends
(11r). One finger moves the tree sideways and the page up and down, two fingers zoom.

**A page that is zoomed itself keeps its gestures.** Safari on an iPhone zooms the page when two fingers come
while it still scrolls. The tree covers most of the window there, and if it took the next two fingers, nobody
could zoom the page back.

**The tree is zoomed by the CSS `zoom`** in an element that scrolls. The text, the links, the scrollbar and the
titles of the rows that stay at the left edge work as they do without a script.

**The scale is a cookie without an end**, `genealogist-tree-scale`, from 25 to 200 %. The server reads it and
draws the tree in its size, so it does not jump after each click on somebody.

## What follows

- Browsers do not agree on where an element under `zoom` is. What moves the tree counts from the sizes that the
  layout gave and from the scroll of the canvas, never from a node it would measure.
- All tabs share the scale, and it ends with the browser, not with the tab as the design first had it. A tab that
  is open keeps its own until it draws another tree.
- More generations (#55) make the tree taller, and the canvas with it. It will need a largest height then.
- A list instead of the tree (#58) has no use for the scale or the row.

## Turned down

- **`transform: scale()`.** The size of the content would not change, so the canvas would not know how far it
  scrolls, and the titles of the rows would not stay at the edge.
- **A canvas moved by the script alone.** Without a script a wide tree could not be seen whole, and the focus
  would have to be brought into sight by hand everywhere.
- **A wheel that zooms.** Whoever goes down to the panel would zoom the tree instead.
- **The scale in the address.** It says how somebody looks, not what at, and every link to a tree would carry it.
- **The scale in the storage of the tab.** The server does not see it, so the tree would come at 100 % and jump.
