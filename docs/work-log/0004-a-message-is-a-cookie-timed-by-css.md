# 0004. A message is a cookie the next page clears, and CSS times it

- Date: 2026-12-24
- Issues: #22

## Context

The design shows a message after an action for 4 seconds, for 10 with a button in it, and an error until
it is closed (10c). A form answers with a redirect, so the message is made by one request and drawn by
the next, and it has to work without a script. The app has no sign-in and no session.

## Outcome

The redirect carries the message in the cookie `genealogist-message`, `HttpOnly` and good for a minute.
The first page that is drawn shows it and clears the cookie; a photo or a script fetched in between
leaves it alone. An animation in CSS hides the message, and pauses while the pointer or the focus is on
it. A script only closes it sooner.

## What follows

- A cookie of `localhost` is sent to every app on this computer, whatever its port, and a message may
  hold a person's name. That is why it lives for a minute, and why it holds a sentence, never a record.
- The text is cut to 200 letters, so the cookie stays under the 4 KB a browser keeps.
- The cookie can be written by somebody else, so its action may lead only to a path of this app.
- Two forms sent at once from two tabs share the cookie, and the later message wins.
- Without a script an error cannot be closed. It goes with the next page.

## Turned down

- **A session in the server's memory.** It keeps the name out of the browser, but the app would get
  sessions for this alone, and every restart in development would lose the message.
- **A parameter in the address.** It shows again on a reload and stays in the history, and a link could
  put any words into the app's mouth.
- **A timer in a script.** Without a script the message would cover the page for good.
