<!-- Hotfix PR: a branch off main → main. See docs/_branching-model.md -->

## What broke

<!-- One line: the problem in the released version. -->

## Fix

<!-- What the fix does. -->

## Database migration

<!-- None, or what it does and that the database file has to be copied first. -->

None.

## Rollback

<!-- With a migration: the command that reverts it, and what was written since that goes with it. -->

Run the previous version.

## After merge

The push to `main` triggers `sync-dev.yml`, which opens a back-merge PR `main → dev`. Merge it with a
merge commit to carry the fix into `dev`.

## Merge method

**Squash.**