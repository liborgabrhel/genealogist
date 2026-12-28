# 0026. A tree is as large as its address says, and its canvas is not higher than the window

- Date: 2026-12-28
- Issues: #55, #128

## Context

Every tree had two generations up and one down. Whoever looked for an older ancestor went from person to person
and never saw them together. The canvas was as high as the tree (log 0024), which with three more generations
would be more than the window shows at once.

## Outcome

**The range is in the address**, `ancestors` from 1 to 4 and `descendants` from 1 to 3, and is left out where it is
the default, 2 and 1. What makes no sense there is the default too. The scale stays a cookie: it says how somebody
looks, the range says what at. Every link to another tree and every dialog over a tree carry it. `/tree` and the
link from the page of a person open the default.

**Each generation is one question**, asked as many times as the range says. Whoever stands in two generations is
asked about once and followed from both. A stored circle ends with the range.

**The tree is laid out from the anchor outwards.** The rows are stacked over and under the ones that were there, so a
further generation moves nobody to the side. A tree narrower than the canvas has the anchor as near the middle as
its edges let it, because centred by its own middle it would jump whenever one side grows. Two rows stand farther
from each other only where the lines between them would not fit.

**The canvas is as high as the tree at 100 %, but not higher than the window** with the header, the row over it and
the legend, and never lower than the default tree. A zoomed out tree is seen whole. A higher one is moved up and
down by all that moved it to the sides, and the wheel stays with the page. Without a script nothing would scroll
it down, so there the canvas is as high as the tree.

**One finger scrolls a higher tree up and down, and past its edge the page.** Until now it always moved the page,
which had nothing to take from it: a tree that fits still leaves it there. The scrollbar at the edge is drawn by
the app, because one of the browser would take the wheel as well.

**The number of persons is of persons**, each counted once wherever they stand. The siblings who are only a number
and the empty places are not in it.

## What follows

- A further choice of what a tree shows goes into `TreeView` in `tree-view.ts`, and every link has it at once.
- A default for every tree (#74) has one place, `DEFAULT_TREE_VIEW`, and `/tree` has to send people there.
- The widest tree of the archive of 248 persons is 70 persons and some 10,000 px wide. A fourth generation down would
  be about twice that, and is a task for rows that break (#56) or a list (#58).

## Turned down

- **The buttons − and + for the generations**, as the scale has them. Two steps to a known number, and at the ends a
  button that does nothing; the numbers show the whole choice and are plain links.
- **A place for each ancestor above their own child, as in a chart.** The parents would move apart with every
  generation, 800 px from the anchor at four, and most of it would be empty.
- **A canvas as high as any tree.** Zoomed out, the tree would stand in the middle of it, under the edge of the window.
- **The range in a cookie.** An address somebody keeps or goes back to would show another tree.
