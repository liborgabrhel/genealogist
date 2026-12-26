# 0022. A tree is read in two steps, and a node is a place in it, not a person

- Date: 2026-12-26
- Issues: #38

## Context

The database refuses neither a circle among the parents nor a third parent (log 0011), and the same person
can be an ancestor from both sides. The first drawing of the tree (11a) showed a family without any of
that. It also did not say whose tree the panel opens, nor whether half-siblings and stepsiblings are among
the three beside the anchor and in the number of the others.

## Outcome

**The tree has a fixed depth and is read by two questions**, one about the anchor and one about all the
parents and children around them. Nothing follows the relationships from person to person, so a circle has
nothing to hang.

**A node is a place.** Whoever belongs to two places stands in both.

**Where everybody stands is worked out on the server** by `layOutTree()`, a function without a database and
without HTML. The tree works without a script, and its tests compare the numbers with the drawing.

**`/tree` leads to the tree this browser showed last**, and when there is none, to the person edited last.
A cookie keeps the id: whose tree somebody is looking at belongs to them and not to the archive.

**Siblings and half-siblings are in the tree, and those written down by hand. Stepsiblings are not**, in the
three nor in the number, because they are joined only by step-parents, who are not drawn (#57). Only a
sibling who shares a parent has a line, and it starts at the parents they share.

**The anchor leads to the page of the person**, because every other node already leads to a tree.

## What follows

- A panel about the anchor (#39) takes that link over, or stands beside it.
- More generations (#55) add one question for each, still at once for the whole generation.
- Step-parents (#57) bring the stepsiblings with them, into the number too.
- `scroll-initial-target` opens the tree at the anchor only in Chrome and Edge. When Safari and Firefox have
  it, the island `AnchorInMiddle` goes.

## Turned down

- **Reading ancestors by a recursive query.** It would need a guard against circles, for a depth that is
  known beforehand.
- **One node for each person.** Lines to a person who is in two generations would cross the whole tree, and
  in a circle there is no row where they belong.
- **A column in the database for the last tree.** It would be a migration and a write on every look at a tree.
- **Laying out in the browser.** The tree would be empty until the script arrives.
