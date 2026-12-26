# 0020. The kind of a sibling is told from the parents, and never stored

- Date: 2026-12-26
- Issues: #109

## Context

Whoever shared a parent was a plain sibling (log 0011), also when the archive knew that the other parents
differ. A child of a step-parent was nothing at all, although both relationships were written down. The
form offered _Sourozenec_ with the hint that no shared parent is written down, which invited to write a
stepsibling as a sibling.

## Outcome

**Three kinds, told by `findSiblings()` in `app/utils/sibling-kinds.ts`** from the parents and the
step-parents alone:

- a **half-sibling** shares exactly one parent, and each of the two has another one. Two shared parents
  make a sibling even when one of them has a third, by adoption;
- a **sibling** is anybody else who shares a parent. While the other parent of either is missing, it may be
  the same one, so the archive does not guess;
- a **stepsibling** shares no parent, and a parent of one is written down as a step-parent of the other.

**A recorded step-parent is needed, a partner of a parent is not enough.** Who married whom does not say
that the children grew up together, nor that the marriage came at that time. Two children who have only
the same step-parent are nothing to each other.

**The type in the database stays `sibling`.** The words take a `Kinship`, which is every stored type and
the two kinds that are only told, so a missing word is an error of the types.

**A written sibling is never rewritten.** One who shares a parent gets the exact word on the screen. One
who shares none and is a stepsibling by the parents stays _bratr_, because the shared parent may only be
missing. The row says that the two do not agree and offers both ways out: add the shared parent, or delete
the relationship (14aa).

**Writing _Sourozenec_ about a known stepsibling is refused**, not warned of. If they share a parent, the
right record is the one of that parent. The menu leaves them out and says so.

**A stepsibling whose parents nobody knows is not in the archive as one.** The form says beside
_Sourozenec_ what to write instead (14ab): the step-parent, of whom the last name is enough, and their
child. When not even that is known, it belongs in the note of the person.

**The question before a deletion compares the siblings with the relationship and without it**, by
`findSiblingChanges()` in `app/data/sibling-changes.server.ts`, so it also names who becomes another kind.

## What follows

- The tree (#38, #57) asks the same function about the whole archive. It takes the links as a list and no
  database for that reason. `listParentLinks()` reads the parents only, so the step-parents have to be
  added to it.
- The message after a save names those who are siblings only by the saved relationship. Whoever was one
  without it and is another kind now is not in it; the overview says what they are. A changed relationship is
  away while it is judged (log 0019), so after a step-mother becomes the mother her children are named again,
  as what they are now.
- The question before a **person** is deleted says nothing about siblings who change with them.

## Turned down

- **A seventh role written by hand.** It needs a migration, and the record would stay when the parents are
  corrected.
- **Telling a stepsibling by a partner of a parent.** See above: the archive would claim what nobody wrote.
- **Rewriting a written sibling into a stepsibling.** The archive cannot tell a wrong record from a missing
  parent.
- **_Nevlastní_ for both kinds**, as people often say. The archive could not name the difference it knows, so
  a half-sibling is _polorodý_.
