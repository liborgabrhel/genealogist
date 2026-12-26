---
name: app-tree
description: |
  How the family tree is read, laid out and drawn, whose tree opens, and what each of its files owns.

  Trigger for:
  - Changing who is in the tree, where they stand, or how a node or a line looks
  - Leading somewhere from the tree, or to it

  DO NOT trigger for:
  - Telling the kinds of siblings apart, which is `app-relationships`
paths:
  - "app/actions/tree/**"
  - "app/data/{family-tree,last-edited-person}.server*.ts"
  - "app/utils/tree-person*.ts"
---

# The tree

- **It is drawn around one person, the anchor**, at `/tree/:treePersonId`: two generations up, one down,
  the partners, and the first three siblings by age. Every node leads to the tree of its person, the
  anchor to the page of theirs. Any other siblings are a number (11e–11j).
- **`/tree` opens the tree this browser showed last**, kept in the cookie `genealogist-tree-person`, or
  else the one of whoever was edited last (`log 0022`).
- **Reading**: `findFamilyTree()` in `app/data/family-tree.server.ts` asks for a whole generation at once
  and never follows whom it finds, so a circle in the data cannot hang it. A deeper tree adds one more
  question, not a loop.
- **A node is a place, not a person.** Whoever is an ancestor from both sides, or in a circle, stands in
  the tree more than once.
- **Laying out**: `layOutTree()` in `tree-layout.ts` knows no database and no HTML. It gives every node,
  line and crossing its coordinates. The sizes are in `tree-measures.ts`, who stands where in
  `place-people.ts`, what is joined in `join-nodes.ts`. A new shape of a family gets a sample in `TREES` in
  `tree-layout.test.ts`, which checks that no two nodes meet and that no line runs through a node or into
  the line of somebody else.
- **A line claims only what is written down.** A sibling hangs from the parents they share with the anchor,
  and one who shares none has no line. A child hangs from the anchor and the partner who is their other
  parent, or from the anchor alone. The thick lines join the anchor's grandparents, parents and children.
- **Stepsiblings are not in it**, nor in the number, because the step-parents who join them are not drawn.
- **For a screen reader** each generation is a list under its title and a node is one sentence, written in
  `person-node.tsx`. What is drawn in it is hidden from the reader, and so are the lines.
- **A tree wider than the window** scrolls in itself, and opens with the anchor in the middle: by
  `scroll-initial-target`, and by the island `AnchorInMiddle` where the browser does not have that. On the
  way from another tree the anchor has the focus.
