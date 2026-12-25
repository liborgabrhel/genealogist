# 0013. A form carries a key, and a second one gets the first answer

- Date: 2026-12-25
- Issues: #90

## Context

The button keeps a form from being sent twice only while a script runs and nothing cancels its wait
(`log 0003`). A double press without a script sent the form twice, and a change of the theme in the
middle of a slow save let it be sent again. The record was then saved twice.

The server saves the first form to the end in both cases, but the browser no longer waits for it, and the
router drops the answer to a request that was given up on. So the answer has to be found again.

## Outcome

**Each drawing of a form has a key**, a hidden field of `Form` and `DialogForm`. `answerFormOnce()`
stands before every action. It remembers what came under a key, as a hash of the address and all values,
and how the app answered: the headers of the redirect, with the message in its cookie. The same form
sent again gets that answer and reaches no action, so no form has to do anything for it.

**Only a saved form is remembered**, which is one answered with 303. A form that was refused, by its
parser or by the database, is saved when it comes again. While the first is being saved, the second
waits for it.

**The same key with other values is another submission.** It is saved, and the message says as what. Only
the last one under a key is remembered: a person changed from A to B and back to A ends as A.

**The answers are in a table, `sent_forms`, for an hour.** Memory of the process would lose them when the
app is restarted, which is when a browser without a script sends again a form that got no answer. The
hour and the clean-up are those of what was deleted (`log 0012`), because the message can name a person.

**A form that has arrived is answered to the end**, whether or not the browser waits, and closing the app
waits for it. An upload that was cut off does not count: it cannot be read, so nothing is saved.

**The key outlives a redraw of the page, but not a save.** The runtime would write the new key over the
old one when the theme changes, so the field keeps its value, except on the page a save leads to. That
page is told by the message, which carries the path it was left for: the form can be drawn again before
that page comes, and takes the message then. A form that stays open after a save (#33) is a new one.
There the same change of the theme, after the save and before the page, does give a new key while the
typed values stay, so #33 has to empty the form itself.

## What follows

- An action that saves a form answers with a redirect and a message. One that answered with a page would
  be run again, and without a message a form that stays open would keep its key, so the same values
  entered next would not be saved.
- With a script, a save that gets no answer at all puts an error in the place of the page, and the form
  is gone with its key. Whoever types it again after that has another form.
- Two records that are the same are added by opening the form twice.
- When the browser returns to the form without a script, it depends on what it kept. A page it kept whole
  has its old key, and the same values are not saved again. One it loads again has a new key with the
  typed values put back, and sending it adds another record. With a script Back does not lead to a form
  that was saved.
- The old page sent again unchanged within the hour gets the first answer, even when the record has been
  changed or deleted elsewhere since. A way back for the form of a person (#103) has to forget the answer
  to the form it takes back.
- A crash of the whole process between the save and the row about it, a few milliseconds, leaves the form
  unknown. So does a row that could not be written, except to a submission that waits already. Closing
  that gap means writing the row in the transaction of the save, which every form would have to do
  itself.
- The rows can name a person, so a backup meant for somebody else leaves them out, as those of
  `log 0012`.

## Turned down

- **A column with the key on each record**, as cz.vednemesicnik has it (its `log 0110` and `formKey`).
  It is written with the record, but each table and each form needs its own, and a correction has no new
  row to carry it.
- **`kept_changes` for the answers.** Its rows are undone and end with a change of the schema, and an
  answer does neither.
- **Asking what to do with other values under a used key.** For a correction it would only be in the way,
  and for a new person the message and the list say that there are two.
- **A key for the question before a deletion.** Its action answers twice alike already. With a key, a
  person who was brought back and deleted again from the old page would stay, and the app would say that
  they are gone.
