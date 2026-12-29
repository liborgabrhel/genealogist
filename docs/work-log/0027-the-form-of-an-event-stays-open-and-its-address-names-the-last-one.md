# 0027. The form of an event stays open, and its address names the last one

- Date: 2026-12-28
- Later: 0033
- Issues: #33, #133

## Context

An event could be written only in the form of a new person. A page of a register is copied one entry after
another, mostly of the same type and from the same place, so the form of an event stays open after a save
and keeps those two (15f). No form of the app did that. The runtime keeps what was typed when it draws
a form again, and a form that is drawn full after its save can be saved a second time (log 0013).

## Outcome

**The address names the saved event**, `?after=<id>`, and `kept` says whose the next one is to the person of the
page. The type and the place are read from that event. A reload keeps them, no script is needed, and nothing
somebody wrote is in the address or the history. When the event is gone, only the person stays.

**The fields are new under each saved event**, by the `entryKey` of `DialogBody`. The dialog, its guard and the
region a screen reader listens to stay the same elements, so the reader hears what was saved.

**An older address of the form leads on to the next one** while the message of a save waits for it. A change of the
theme between the save and the next form would otherwise draw the saved values under a new key.

**What was saved is said in the form.** The message at the foot of the page lies under the dialog, where nobody can
press what it offers. It is the same message, with the same cookie.

**Two fields say whose an event is**, _Čí je to událost_ and _S kým jen souvisí_ (15e), and nobody is in both. An own
death turns off _Žijící_ without a word, as the form of a new person does.

## What follows

- Another form that stays open takes `entryKey`, `isInForm` and `followFormMessage()` as they are.
- An event cannot be corrected or deleted yet (#34), but for the birth and the death in the form of a person.
- The form belongs to the page of a person: its address, its preset and `AddEventPage` all need one. The page of
  all events (#48) and the correction of an event (#34) first take the fields out of `AddEventPage`.

## Turned down

- **The first person as the one an event belongs to**, unless it is a wedding, as #33 proposed. A birth of twins and
  a moving of a family have more of them, and nobody would see from the form why the order matters.
- **The type and the place in the address.** What somebody wrote about their family would stay in the history of the
  browser.
- **A new key on the whole dialog.** The region for a screen reader would be new too, and a new one is not read.
- **A warning before an unlikely event**, such as 1823 typed for 1923. It is drawn (15i) and has an issue of its own,
  #136.
