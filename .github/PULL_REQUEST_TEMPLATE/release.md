<!-- Release PR: dev → main. See docs/_branching-model.md -->

## Summary

<!-- One line: the theme of this release. -->

## What ships

<!-- One bullet per shipped PR, with #refs; group related PRs. -->

## Database migration

<!-- None, or the migrations this release brings and what each of them does. Migrations run when the
     server starts, on a database that also holds the photos and the documents: say here that the
     database file has to be copied first. -->

None.

## Rollback

<!-- With a migration: the command that reverts it, and what was written since that goes with it. -->

Run the previous version.

## Merge method

**Merge commit.** Squashing a `dev → main` release would permanently diverge the branches.