# 0025. An empty place in a tree carries the role and the tree in the address

- Date: 2026-12-28
- Issues: #40

## Context

A parent the archive does not have was drawn as an empty place that led nowhere. Log 0023 expected it to use
`from=tree` as it is. That names no tree: it means the one of the person in the dialog. Over a parent of the
anchor the person in the dialog is that parent, so the way back would end in another tree.

The issue also asked for a place that says _matka_ or _otec_ when the other parent is recorded with their sex.

## Outcome

**The address says what the place knows.** `role=parent` chooses the role, and `tree=<id>` names the anchor,
only when it is somebody else than the person in the dialog. Closing, a save and a refused form all lead back to
that tree, and to the tree of the person in the dialog when the anchor is not in the archive any more.

**A role from the address is what the form came with**, not a change somebody made, so the form closes without a
question. A gap for a parent in the panel, on the page of a person and in the overview of their relationships
carries it too.

**The place never says _matka_ or _otec_** (11v), and the sex of a new person is not filled in. That one parent is
a man does not say that the other is a woman (log 0022), and the archive takes two fathers.

**The form starts at the search in the archive** (14e), so that nobody is written down twice. A new person is one
switch away, and their fields are there at once when nobody else is in the archive.

**The focus stays in the place where somebody works** (11w): after a save it goes to the other empty place of the
same person, and once there is none, to that person's node.

**An island reads the form once the island in it is ready.** With a role in the address the other person's island
leaves somebody out at once. A microtask (log 0017) comes before the picker in it has taken over what the server
drew, and the `<select>` then ends with some persons twice, so the picker says when it is ready.

## What follows

- An island with another one in it waits for an event of that one before it draws something else than the server.
- A place for another relative, such as a partner or a child, needs only its own role in the address.
- `tree` is read by the form of a relationship alone. Another dialog that is opened from the tree about somebody
  else than the anchor has to read it too.

## Turned down

- **Filling in the sex by the other parent.** It would be a guess that looks like a record.
- **Opening the fields of a new person at once.** Whoever is in the archive already would be added again.
- **Always writing `tree` into the address.** From the panel and over the anchor it would only repeat the person.
