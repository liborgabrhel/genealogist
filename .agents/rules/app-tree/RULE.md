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
  - "app/utils/tree-{person,scale}*.ts"
  - "app/utils/public/tree-scale.ts"
---

# The tree

- **It is drawn around one person, the anchor**, at `/tree/:treePersonId`: their ancestors and descendants,
  the partners, and the first three siblings by age. Every node leads to the tree of its person, the
  anchor to the page of theirs. Any other siblings are a number (11e–11j).
- **The address says how many generations**: `ancestors` from 1 to 4 and `descendants` from 1 to 3, left out
  where they are the default, 2 and 1 (`log 0026`). `tree-view.ts` reads and writes them. A link to another tree
  is `hrefToTree()`, and a dialog over the tree carries them too, or closing it would lead to the default.
- **They are chosen by links in `generation-choice.tsx`** (02k, 11x), the chosen number one too, so that nobody
  loses the focus. From 640 px of the canvas it lies in the row with the scale, in a narrower one it is a row
  over it that leaves with the page. After a choice the page and the anchor stand still, `followDrawing()` in
  `tree-controls.tsx` glides to a new generation at the edge and says the range and the number of persons.
- **The header says how many persons of the archive are in the tree** (`PageCount`).
- **A short arrow says that the archive goes on** (11x): over whoever in the farthest generation has recorded
  parents and under whoever has children. `withParents` and `withChildren` of `FamilyTree` have them and
  `find-continuations.ts` their places. Nobody else has one, because the tree has their parents or an empty
  place for them.
- **The marks and the green lines are turned on and off in the legend** (02l, 11aa, 11ab). What is on is in the
  address with the range: `lines=thin`, `parentless=marked`, `incomplete=marked`. `find-marks.ts` says who has a
  mark: _parentless_ is whoever has no recorded parent, of everybody in the tree and not only of those with an
  empty place, _incomplete_ whoever has no first name or a `?` instead of a year (`writeLifeYears()`). The
  legend counts them also while they are not shown. A mark is said in the sentence and the title of the node only
  while it is seen, and a missing year not again, because they always say it.
- **A switch of the legend is a form** (`legend-switch.tsx`), so it works without a script. Its button is the first
  child: after a navigation an element keeps the focus by its place in the parent, and the number of hidden inputs
  changes. Nothing moves after a press.
- **`/tree` opens the tree this browser showed last**, kept in the cookie `genealogist-tree-person`, or
  else the one of whoever was edited last (`log 0022`).
- **Reading**: `findFamilyTree()` in `app/data/family-tree.server.ts` asks for a whole generation at once,
  and as many times as the range says, so a circle in the data cannot hang it. Whoever stands in two generations
  is asked about once.
- **A node is a place, not a person.** Whoever is an ancestor from both sides, or in a circle, stands in
  the tree more than once. The id of a node (`node-ids.ts`) is therefore the way to it from the anchor, and
  `listPeople()` has persons, not nodes.
- **Laying out**: `layOutTree()` in `tree-layout.ts` knows no database and no HTML. It gives every node,
  line and crossing its coordinates, from the anchor outwards, so a further generation moves nobody to the side. The sizes are in `tree-measures.ts`, who stands where in
  `place-people.ts`, what is joined in `join-nodes.ts`. A new shape of a family gets a sample in `TREES` in
  `tree-samples.ts`: the tests check on each that no two nodes meet, that no line runs through a node or into
  the line of somebody else, and that the way to the anchor runs from node to node.
- **A line claims only what is written down.** A sibling hangs from the parents they share with the anchor,
  and one who shares none has no line. A child hangs from the anchor and the partner who is their other
  parent, or from the anchor alone. The thick lines join the anchor with all their ancestors and descendants. Each
  has a thin one under it, which stays when they are turned off.
- **The line to a former partner is dotted** (11i), the kind `former`, by `isFormerPartner()`. A widowed one is a
  present one, with a plain line. Dashes lead to an empty place. The dots stay when the green lines are turned
  off, and the way covers them. The line between two parents is always plain: it says whose child somebody is, not
  whether the two are together.
- **A row of children is never broken, shortened or put behind a button** (11c), however wide it is: the tree can be
  moved and zoomed.
- **An empty place is a link** (11v): one beside a recorded parent, two where there is none. It opens the form
  of a relationship over the tree with the role of a parent, and never says _matka_ or _otec_, because the sex
  of one parent does not tell that of the other. Its `data-next-focus` is the id of the node under it, which
  has the focus once nobody is missing over it (11w).
- **Stepsiblings are not in it**, nor in the number, because the step-parents who join them are not drawn.
- **For a screen reader** each generation is a list under its title and a node is one sentence, written in
  `person-node.tsx`. What is drawn in it is hidden from the reader, and so are the lines and the arrows, which
  the sentence says in words.
- **The panel beside it** is about the anchor (11k–11o): `tree-panel.tsx` from `findPersonProfile()`, made of
  the parts of the page of a person. It names everybody the archive has around them, whom the tree does not
  draw too, and every name leads to a tree. Its dialogs carry `from=tree`, lie over the tree and lead back to
  it (`log 0023`). A dialog about somebody else than the anchor, opened by an empty place over a parent, carries
  the anchor in `tree` as well (`log 0025`). A further part of it is a `RecordCard` with `level={3}`, which loses its outline there.
- **The wheel scrolls the page, never the tree.** From 880 px of content the tree stands still beside the
  panel, by the `--tree-height` that `tree-page.tsx` writes: what is added over or under the canvas counts
  into it, the rows of the controls and each line of the legend too. How many lines it has at which width is in
  `tree-measures.ts`, measured with the words of today, so a longer word or a further switch is measured anew. The
  sample of a former partner is in the legend only when the tree has such a line, so there are two sets of widths.
  In a narrower one the panel is under the legend.
- **The canvas has the height of the tree at 100 %**, whatever the scale, but it is not higher than the window with
  what stands over and under it (`--highest-canvas`), nor lower for that than the default tree. A higher tree is
  moved up and down in it. Without a script nothing would move it, so the canvas has no such limit. The tree in it is zoomed by the CSS
  `zoom` and the property `--tree-scale`, so it stays text and links. A smaller one stands in the middle by
  its height, and sideways with the anchor as near the middle as its edges let it, by `--tree-left` and
  `measureMargin()` alike, so that another generation moves nobody to the side. What must not shrink or grow with it, a line or the title of a row, divides by that property (`log 0024`).
- **A tree higher than its canvas has a scrollbar of its own** (02k, 11z), `TreeRail`, because the browser hides
  one or gives it the wheel. A finger scrolls such a tree up and down, and past its edge the page.
- **The scale** is in the cookie `genealogist-tree-scale`, which `app/utils/tree-scale.ts` reads, so the
  server draws the tree in its size. It holds for every tree until the browser is closed.
- **A new anchor is a new canvas**, by its `data-rmx-key`, with the same scale. Under a dialog and after it
  the canvas stays, and `keepView()` in `tree-mover.ts` keeps its scale and the person in their place, also
  when the dialog has added somebody and the tree is laid out anew. Under a new generation it scrolls the page,
  as far as there is a page to scroll.
- **It opens with the anchor in the middle**, by `scroll-initial-target` and by the island where the browser
  does not have that. On the way from another tree the anchor has the focus.
- **`TreeControls` in `public/` moves the tree** (11p–11s): the row over the canvas, the keys `+`, `−` and
  `Home`, and what the hand does on the canvas. A drag is in `drag-tree.ts`, a wheel with Ctrl or ⌘ and two
  fingers in `pinch-tree.ts`, a node that gets the focus in `reveal-node.ts`. All of them move it through
  `tree-mover.ts`, whose sums are in `tree-position.ts`. It counts from the sizes the server knows and from the
  scroll of the canvas, because browsers measure an element under `zoom` each in its own way.
- **The arrow keys go by kinship, not by what is nearest** (11t): up and down only where a line leads, to the
  sides along the row, empty places too. Up they lead to an empty place only where no parent is recorded.
  `find-neighbors.ts` says where, and the server writes it on each
  node as the keys of places (`placeKey()`), so another generation or a new kind of node is added there and
  the island stays as it is.
- **The way to the anchor** (11u) is seen 300 ms after the pointer or the focus of the keyboard comes to a
  node. `find-ways.ts` says through whom it goes and reads it from the lines that are drawn, so a new kind of
  line needs only to end at the node or on the line it belongs to. `NodeWay` stands right behind the node and
  CSS alone shows it. The order over the canvas is lines, way, nodes, frames of the way, title of a row.
- **The state of the island is on its row**, as `data-can-move` and others, and the styles of the canvas read
  it from there. The canvas is the server's, and a navigation writes its attributes anew.
- **Without a script** the generations can be chosen and the switches of the legend work, the buttons over the
  canvas are hidden and the tree scrolls sideways.
