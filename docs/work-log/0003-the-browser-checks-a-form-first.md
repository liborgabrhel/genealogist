# 0003. The browser checks a form first, and the button keeps it from being sent twice

- Date: 2026-12-24
- Later: 0013
- Issues: #21

## Context

The design writes an error under its field, in place of the hint (02b). A `required` field left empty
never gets that far: the browser stops the form with a message of its own. A form that is on its way
could be sent again by a second press, and the server would save the record twice.

## Outcome

The browser keeps its check. A field it refused takes the look of an error (`:user-invalid`), and the
sentence under the field is always the server's. `SubmitButton` refuses another submission until the
answer is drawn, and says that it waits once that takes 300 ms.

## What follows

- Every rule still has to be in the form's parser: without a script, or for what HTML cannot say, the
  server's answer is the only one.
- A record can still be saved twice: by a double press without a script, and with one when another
  navigation, a change of the theme for example, cancels the wait for a save the server goes on with.
  A key sent with the form would stop both on the server; it is worth it once a duplicate is hard to
  delete.
- #24 replaces the date input, whose half-typed value is the main reason for the browser's check. The
  choice can be made again then.

## Turned down

- **`novalidate` on the forms,** so the sentence of 02b shows for an empty field too. A half-typed date
  is sent as an empty one, so it would be lost without a word, and a photo would be uploaded only to
  learn that its name is missing.
- **`disabled` on the button while it waits.** It would lose the focus of a keyboard.
