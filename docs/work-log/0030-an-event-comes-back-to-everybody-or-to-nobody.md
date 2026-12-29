# 0030. An event is deleted for everybody and comes back to everybody or to nobody

- Date: 2026-12-28
- Later: 0031
- Issues: #34, #141

## Context

An event written by mistake stayed in the archive unless everybody it was linked to was deleted. A person who is
deleted cannot get another birth meanwhile, so what is taken back with them was never compared with what came
since (log 0012). Those an event is linked to stay in the archive, so within the hour somebody can write them
another birth or death, or mark them as living.

## Outcome

**An event is deleted for everybody at once.** It is one record, and the question before it names everybody whose
timeline loses it (15m). Nobody is deleted with it.

**It comes back whole or not at all.** When another own birth or death of any of its owners is in the way, or a
mark of the living, nothing is written, the message says who and why, and the change stays kept so that it can be
tried again (15n). Bringing it back to some of them would lose the rest for good, and nobody would learn it from
the message.

**A mark of the living is in the way only when it is younger than the deletion.** A person could have been marked
beside a recorded death before, and then the event comes back to what was there. It is told by `updated_at` of the
person, so another correction of theirs after the deletion counts as well.

A link that waited for the event since an earlier deletion would be given up beside any mark, so there every mark is
in the way.

**The only thing left out is a link of somebody who is not in the archive.** It waits and comes back with them, as
their relationships do. When nobody is left the event does not come back, because no page would lead to it.

**The question is about the event and its links.** What it sends is `updated_at` with the ids of the linked by their
roles, since a new person and a deleted one change the links and leave the event alone.

## What follows

- `deleteEvent()` and `restoreEvent()` need no page of a person, so the page of all events (#48) can use them.
- An own birth or death that the form of a person deletes still has no way back (#103). It could go through the
  same change, with the same refusal.
- A birth or a death can come back so that the death is before the birth, when the other one was written or corrected
  meanwhile. Both are shown as they are and the form of the person refuses to save until one of them is corrected.
  Refused here, the event would be gone after an hour.
- Whoever loses their death stays without the mark of the living, as after a correction (log 0029).
- A type that nobody uses any more stays after its last event is deleted (#76).

## Turned down

- **Taking only the link away**, so that the event would stay with the others. That is a correction, and the form
  it is deleted from does it.
- **Counting the persons in the question.** A number does not say whether the one who should have kept the event is
  among them.
- **Turning _Žijící_ on again with the deletion of a death.** The archive does not know whether it was on.
