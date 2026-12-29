---
name: app-forms
description: |
  How a form and a dialog are built, what keeps a form from being saved twice, and what the app says after it.

  Trigger for:
  - Adding or changing a form, a field, a dialog or a question
  - Writing an action that saves something

  DO NOT trigger for:
  - How a date is typed and read, which is `app-events`
  - Choosing a person, which is `app-persons`
paths:
  - "app/actions/{events,persons,photos}/**/*.{ts,tsx}"
  - "app/actions/refuse-save.ts"
  - "app/middleware/**/*"
  - "app/ui/{button-link,dialog*,field*,form*,page-with-form,question-dialog*}/**/*"
  - "app/ui/public/{button,dialog-guard,field*,loss-question,submit-button,suggestion-field}/**/*"
  - "app/ui/public/{field-*,form-focus,guard-loss,has-changes,keep-selection,move-active,place-menu}.ts"
  - "app/utils/{form-*,message}.ts"
  - "app/utils/public/suggestions.ts"
---

# Forms and dialogs

- **A form** is a `Form` of `Field`s, each a `FieldLabel` and its control; `Field` ties the hint or the
  error to it. It ends with `FormActions`, whose `SubmitButton` keeps it from being sent twice
  (`log 0003`). Another button is a `Button`, and a link drawn as one a `ButtonLink`. One of several
  options that need a word of explanation is a `FieldTile` in `FieldTiles`.
- **It is parsed and validated beside its controller** (`person-form.ts`), never in a page. A query that
  saves it runs in `refuseSave()`, so a database that refuses it returns the form with its values.
- **A form sent twice** is saved once, and a new form does nothing for it. `Form` and `DialogForm` draw a
  `FormKey`, and `answerFormOnce()` in `app/middleware/` gives the same key with the same values the
  answer of the first submission, for an hour. It remembers only a 303, so an action that has saved its
  form answers with `redirectWithMessage()`, by which a form that stays open gets a new key, and one that
  has not returns the page. The same key with other values is another submission. A `QuestionDialog` has
  no key, so its action answers a second submission itself (`log 0013`).
- **What the app says after an action** is a message: `redirectWithMessage()` in `app/utils/message.ts`
  sends it with the redirect, in a cookie that the next page shows and clears. What follows from the
  action are its `notes`. How long it stays, and that it waits under the pointer or the focus, is CSS
  (`log 0004`).
- **A text the archive has some values for** is a `SuggestionField`, `app/ui/public/suggestion-field/`. It takes
  the values with how many times each is used, the most used first, and its `words`, which say what they are.
  The text is the value, so the action turns one that differs only in case and accents into the value there
  is, and makes a new one of any other. `app/utils/public/suggestions.ts` finds them and tells a likely typo,
  which is only offered to be put right and never stops a save (`log 0028`).
- **A menu under a field**, that one and the choice of a person, is in the top layer. Its look is in
  `field-menu-style.ts` and `field-box-style.ts` in `app/ui/public/`, its place in `place-menu.ts`.

## A dialog with an address

It is a page over another one: `Document` takes a `Dialog` as `dialog`, draws it open over the `Page`
and makes the rest `inert`.

- **Its parts** are a `DialogHeader` with the `DialogTitle` and a `DialogForm` of a `DialogBody` and a
  `DialogFooter`. It scrolls as a whole, and only the footer stands at the foot of the window.
- **Every way out** is the link to `closeHref`, and the island `DialogGuard` asks before a change is lost
  (`log 0009`) and gives the focus back to the link that was pressed. A gap that was
  filled in leaves it to the button to the same dialog, a link without `data-opener`, unless its
  `data-next-focus` names another element. When the link is gone with what was deleted or saved,
  `nextFocusId` names what gets the focus instead (`log 0019`). `find-opener.ts` has the order.
- **It opens with the focus on its `autofocus`.** Where that question is answered already,
  `data-first-question` marks the one the guard goes on to, except by touch.
- **The page under it** is the one it was opened from: a dialog of a person lies over their page, one that
  corrects a relationship over the overview of their relationships, and one that is opened elsewhere too
  carries `from` in its address, which only `app/actions/persons/dialog-origin.ts` reads and writes
  (`log 0018`). `PersonOriginPage` draws the page of the person or their tree under it (`log 0023`), and
  `EventOriginPage` the page of the person or that of all events under a dialog of an event (`app-events`).
  A page in another part of the app than the address of the dialog gives `Document` its own `path`, by
  which the app panel marks the part.
- **What has to be read before the form is sent again**, and takes more than a sentence, is a
  `FormNotice` with a `FormNoticeTitle`, given as `notice`.
- **A dialog that stays open after a save** goes to an address that names what was saved. That name is the
  `entryKey` of its `DialogForm`, under which the fields are new and hold only what the page gives them. Its
  message has `isInForm`, so `DialogForm` says it above the fields and not the page under the dialog, and
  `closeLabel` is _Zavřít_. The action that draws the form begins with `followFormMessage()`: a change of the
  theme may draw the older address first, whose filled in form would be sent again (`log 0027`).
- **Two dialogs of one record**, where one leads straight to the other, have each a `recordId` of their own, or
  the second would keep what was typed in the first.
- **A question about a record** is a `QuestionDialog` instead, with a `QuestionDialogTitle`, what the
  answer does and the `QuestionDialogActions`.

## A form beside a page

It is a part of the page and no dialog, so the rest of the page can be used while it is open (15w, `log 0033`).

- **`PageWithForm`** holds a `FormBeside` and the `PageBody`. The form stands beside it, or over it in a narrow
  page. It has the parts of a dialog, and `Document` gets `hasForm`, by which a message stays clear of its footer.
- **What is typed stays** while the page is drawn again: `draft="kept"` tells `DialogForm` to leave its fields
  alone, and `draft="returned"` that this is the answer to the form, which it has to show.
- **Its guard** is an island of its own, because which pages keep the form is a matter of the page
  (`keeps-entry.ts` of the events). The question, the watch over the ways out and the focus are shared with
  `DialogGuard`: `LossQuestion`, `guard-loss.ts` and `form-focus.ts` in `app/ui/public/`.
- **It asks for the focus only when it has just been opened or saved**, never on another page of the list or
  under a dialog.
