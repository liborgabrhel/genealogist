---
name: app-relationships
description: |
  How a relationship is stored, read and asked for, and what is checked before it is saved.

  Trigger for:
  - Reading or writing a relationship, or showing somebody's relatives
  - Changing what is refused, warned about or noted when one is saved

  DO NOT trigger for:
  - Bringing a deleted one back, which is `app-kept-changes`
paths:
  - "app/actions/persons/**/*{relati,sibling}*.{ts,tsx}"
  - "app/data/{fitting-roles,parent-links,person-roles,relationship-*,relationships,sibling-changes}*.ts"
  - "app/utils/{date-bounds,relationship-*,sibling-kinds}.ts"
  - "app/utils/public/relationship-*.ts"
---

# Relationships

- **A relationship** has one of the types in `app/utils/public/relationship-types.ts` and is two rows, one
  from each side, which the database keeps together. A row reads "source is `type` of target". New and
  changed ones are written only by `app/data/relationships.server.ts`: `createRelationships()` writes both
  rows and `findRelatives()` reads the relatives of the persons it is given, so a list asks for its page
  only.
- **Siblings** come from the parents (`log 0011`), and only a sibling of whom nothing is written down has
  no `relationshipId`. `findSiblings()` in `app/utils/sibling-kinds.ts` tells a sibling, a half-sibling
  and a stepsibling apart, and nothing stores the kind: a row says `sibling`, and `Kinship` is the type of
  a word that names any of them. A stepsibling comes only from a recorded step-parent, in `stepSiblings`,
  and a written sibling whom the parents make a stepsibling stays among `siblings` with their
  `joiningParentIds` (`log 0020`).
- **The id in an address** is that of the row whose target is the person whose overview it is over.
- **A form asks for a role**, in which a partner of any kind is one, and `toRelationshipType()` makes the
  type of it (`log 0015`). A link that knows the role, as every gap for a parent does, puts it in the address
  with `app/actions/persons/relationship-preset.ts`. The form comes with it chosen, starts at who it is (14e)
  and closes without a question, because nobody has changed anything (`log 0025`). The address may say the
  kind of a partner and the other person too. With the person chosen as well it starts at the role; one who
  cannot be chosen is left out, and it starts at who it is.
- **It is checked in the transaction that saves it**, as `saveRelationship()` in `app/actions/persons/`
  does. `findRefusal()` in `app/data/relationship-refusal.server.ts` says why it cannot be, and
  `checkRelationship()` in `app/data/relationship-checks.server.ts` what is unlikely about it and what is
  worth knowing. The rules are in `app/utils/relationship-warnings.ts` and `relationship-notes.ts`, and
  compare dates only by `app/utils/date-bounds.ts`. A form confirms each warning by its key, so another
  choice is asked about again (`log 0016`).
- **A relative who is new** is written in the same transaction, and taken back with it whenever the
  relationship is not saved (`log 0017`).
- **A changed one** is asked the same by `changeRelationship()`. It is away meanwhile, so that it is not in
  its own way, and nothing is asked about a change of the note alone (`log 0019`).
