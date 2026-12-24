---
name: self-review-before-pr
description: |
  Self-review the full diff before opening a PR or requesting an automated review.

  Trigger for:
  - Preparing to open a pull request
  - Requesting an automated review
  - Finishing a feature or fix branch before hand-off

  DO NOT trigger for:
  - Work-in-progress commits that are not yet up for review
---

# Self-Review Before PR

Before opening a PR or requesting an automated review, review the **entire diff** yourself first
(`git diff <base>...HEAD`, three dots). The goal is to catch as much as possible up front so review rounds stay
short.

## How

Read every changed hunk and check it against the checklist below. Fix what you find, then re-run the
gates (`AGENTS.md` § For the workflow skills) before pushing.

## Checklist

### Correctness / data safety

- **Persistence lifecycle** — clear or delete persisted state (localStorage, cookies, …) only once
  the operation truly succeeded, not optimistically before a request that can still fail (server
  validation, expired session/CSRF).
- **Serializable payloads** — never `JSON.stringify` `File`/`Blob`/class instances into storage;
  they become `{}` and corrupt a later restore. Strip non-serializable fields first.
- **Several writes are one transaction** — a record and the rows that link to it are saved together
  or not at all.

### Islands and the browser

- **Listeners end with their island** — tie them to `handle.signal`, so nothing answers for a
  component that is gone.
- **The page works before the script** — a form still sends and shows its errors as plain HTML.
- **Nothing private under `public/`** — whatever sits in `app/**/public/` is served to anybody who
  asks.
- **`beforeunload`** — set `event.returnValue = ''` as well as `preventDefault()` so the native
  prompt shows in all browsers.

### Consistency / hygiene

- **PR description matches code** — every claim in the description is actually implemented, or fix
  the description.
- **Parallel code paths agree** — sibling files doing the same thing (e.g. the add / edit routes)
  are wired identically.
- **Conventions** — kebab-case files, one component per directory, `type` not `interface`, no
  abbreviations in identifiers, one topic per file.

## Why

Every review round costs an agent's reading of the diff and a wait. A few minutes with this
checklist removes most findings before they cost one, and keeps the remaining rounds focused on
genuinely subtle issues.