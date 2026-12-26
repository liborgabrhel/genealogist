# 0015. A relationship is asked for as a role, and whether it fits is checked twice

- Date: 2026-12-25
- Later: 0016, 0017, 0018, 0019, 0020
- Issues: #30

## Context

The app could store a relationship (log 0011) and choose a person (log 0014), and no form used either.
The first drawing of 14a had one role _Partner_ with a switch for a former one. The archive tells a
marriage from a partnership without one, so the drawing could not say which of the four types to store.

## Outcome

**The form asks for a role, not for a type.** There are six roles, and a partner of any kind is one of
them. What kind is a second question with four answers, the four types themselves, and nothing is chosen
beforehand: a marriage nobody confirmed would otherwise be stored by not looking (14a, 14f).
`toRelationshipType()` in `app/actions/persons/public/relationship-role.ts` makes the type, for the
server and for the preview.

**Whether the two fit is asked twice.** The page carries for each role the ids of those who cannot have
it, so the choice changes with the role and asks the server nothing. `saveRelationship()` asks
`findFittingRoles()` again inside its transaction, because the form may be old and because without a
script everybody is offered. What it refuses it says in one sentence, and the person is let go.

**The choice of a person speaks through its select.** After each change the `PersonPicker` sends `input`
and `change` from the hidden `<select>`, as a browser would. The form around listens to one event for the
role, the kind and the person, and reads them all from the form.

**Whoever a role leaves out is explained, not hidden.** The picker is given them as `omission`, with a
sentence. It says it when a search would have found them, and in place of somebody chosen whom another
role left out. That one comes back when a role that fits is chosen again. A person the save refused is let
go in the same way, so the field says why it is empty.

## What follows

- The refusal is one sentence for every reason. #35 says the reason and draws the circle, from the same
  place in `saveRelationship()`.
- #36 adds a person from within this dialog. The new one has to fit the role that is chosen.
- To mark a partner as a former one is a change of both rows (#37). This form cannot do it, because a
  partner of any kind is left out of the role.
- Siblings written by hand stay written when a shared parent is added later. Nothing shows them twice,
  because `findRelatives()` joins the two, and they hold if the parent turns out to be a mistake.
- The address holds the person and the list, not the role. An empty place in the tree (#40) knows the
  role, and will need to send it.
- Without a script the preview is drawn by CSS from the two questions. It cannot name the other person.

## Turned down

- **A switch for a former partner** beside the choice between a marriage and a partnership. It makes two
  controls of one answer, and one of them is right without being looked at.
- **Nine roles, one for each type.** Four of them would be partners, and the choice of six is already as
  much as a phone shows at once.
- **Asking the server when the role changes.** The page has every person already (log 0014), and it would
  need a state of waiting and an answer for when it fails.
- **A property of the picker that is called with the choice.** A form of the server cannot give one to an
  island, and the event works for a select without the picker too.
