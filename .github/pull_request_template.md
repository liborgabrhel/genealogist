<!-- Default template, for feature/fix → dev. Release → main: --template release.md, hotfix → main:
     --template hotfix.md. See docs/_branching-model.md -->

## Summary

<!-- One line: what this PR does. -->

## Changes

<!-- One bullet per notable change. -->

Closes #NNN

## Checks

<!-- Confirm before merging; delete what does not apply. -->

- [ ] The typecheck, the linters and the tests pass (commands in `README.md`)
- [ ] Database migration: none / included — call it out
- [ ] A screen that changed matches its drawing in the design canvas (file and anchor, e.g. `11b`),
      or the PR says why it departs from it
- [ ] Nothing about a real person and no secret is in the code, the tests or the documents

## Merge method

**Squash**, with a Conventional Commit subject as the title.