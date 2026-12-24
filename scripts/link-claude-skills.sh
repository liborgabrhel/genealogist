#!/bin/sh

# Links each project skill from .agents/skills into .claude/skills, where Claude Code discovers
# skills. .claude/skills is gitignored, so a fresh clone has none until this runs.
#
# The `remix` skill is the scaffolder's, not tracked: it is copied from the installed
# @remix-run/cli's template (run `npm install` first) on every run.
#
# One link per skill rather than one link for the whole directory, so personal skills can sit next
# to the project ones. Idempotent: a correct link is left alone, a link pointing elsewhere is
# replaced, a dangling link to a removed skill is deleted, and a real file or directory is never
# clobbered (it is reported and skipped).
#
# Usage: npm run claude:skills:link

# Callers invoke this as `sh ./scripts/...`, which ignores shebang flags.
set -e

cd "$(dirname "$0")/.."

SOURCE=".agents/skills"
TARGET=".claude/skills"
REMIX_SKILL="node_modules/@remix-run/cli/template/.agents/skills/remix"

if [ -d "$REMIX_SKILL" ]; then
  rm -rf "$SOURCE/remix"
  cp -R "$REMIX_SKILL" "$SOURCE/remix"
else
  echo "Skipped $SOURCE/remix: @remix-run/cli is not installed, run npm install" >&2
fi

mkdir -p "$TARGET"

# Remove links to skills that were renamed or removed.
for LINK in "$TARGET"/*; do
  [ -L "$LINK" ] && [ ! -e "$LINK" ] || continue
  case "$(readlink "$LINK")" in
    "../../.agents/skills/"*) rm "$LINK" && echo "Removed dangling $LINK" ;;
  esac
done

for SKILL in "$SOURCE"/*/; do
  [ -f "${SKILL}SKILL.md" ] || continue
  NAME=$(basename "$SKILL")
  LINK="$TARGET/$NAME"
  EXPECTED="../../.agents/skills/$NAME"

  if [ -L "$LINK" ]; then
    [ "$(readlink "$LINK")" = "$EXPECTED" ] && continue
    rm "$LINK"
  elif [ -e "$LINK" ]; then
    echo "Skipped $LINK: it is a real file or directory, not a link. Remove it to use the project skill." >&2
    continue
  fi

  ln -s "$EXPECTED" "$LINK"
  echo "Linked $LINK -> $EXPECTED"
done
