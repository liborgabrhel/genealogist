# 0023. The panel beside a tree changes with the anchor, and its dialogs lead back to the tree

- Date: 2026-12-26
- Later: 0025
- Issues: #39

## Context

A tree said only the name and the years of the person it is drawn around (log 0022). The issue asked for a
panel about them and for a canvas that _stays where it was_ when the anchor changes. A new anchor lays the
whole tree out again, though, so the same scroll would show another place, and the new anchor could be out of
sight. The dialogs of a person led back to their page or to the list (log 0018), never to a tree.

## Outcome

**A new anchor opens a new canvas with them in the middle.** What stays where it was is the page and the
canvas under a dialog, whether it is closed or saved, because the anchor is the same then.

**The panel is a part of the page of a tree**, with no address and no state of its own (11k). It cannot be
closed. It is an extract: who the person is and who is around them. The rest is on their page.

**In the panel everybody is there by name and leads to their tree** (11n), the derived siblings and the
stepsiblings too, whom the page of the person has as numbers.

**A dialog opened from the tree carries `from=tree`**, lies over the tree and leads back to it. The question
before a deletion, asked in the form over the tree, carries `from=tree-form`, so that its way out is that
form. A person who was deleted has no tree, so that ends in the list.

**When the pressed link is gone, the focus goes to the button that stays**, in every dialog, and no longer to
the first link to the same address (log 0018). In the panel other gaps stand before the button.

**The tree and the panel are read by two queries**, `findFamilyTree()` and `findPersonProfile()`. A few rows
are read twice; one query for both would tie the page of a person to the shape of the tree.

**Only the page scrolls down.** The tree stands beside a longer panel by `position: sticky` (11l), with its
height written by the server, which has laid it out.

## What follows

- An empty place in the tree that opens the form of a relationship (#40) uses `from=tree` as it is.
- Dragging and zooming (#41) may move the canvas and nothing around it. A new anchor still has to come into
  sight.
- The photos of the person (#45) are one more `RecordCard` in the panel.
- With the overview of the relationships the way back is only _Rodokmen_ in the panel of the app. When that
  is not enough, the overview needs an origin too.
- The link in a message about an unusually long life opens the form over the page of the person, as it does
  after a relationship added from the list. It may be about the relative, whose tree is another one.

## Turned down

- **A canvas that keeps its scroll when the anchor changes.** It would keep a number, not the place.
- **A panel that can be closed.** The app would have to remember it, and the tree would be left without the
  way to correct anything.
- **A panel that scrolls by itself.** There would be two ways down on one page, and the place in it would be
  lost under a dialog (11l).
- **A drawer over the tree in a narrow window.** It would cover the people it leads to, and without a script
  nobody could shut it (11m).
