#!/bin/sh

# Links each project skill from .agents/skills into .claude/skills and each rule that names its
# files from .agents/rules into .claude/rules, where Claude Code discovers them. A rule without
# `paths:` is about a situation, not a file, and would load into every session: it is not linked.
#
# The links are gitignored, and the postinstall in package.json runs this, so an install writes
# them, in a worktree its own.
#
# The `remix` skill is the scaffolder's, not tracked: it is copied from the installed
# @remix-run/cli's template (run `pnpm install` first) on every run.
#
# One link per skill and rule rather than one link for the whole directory, so personal ones can
# sit next to the project's. Idempotent: a correct link is left alone, a link pointing elsewhere is
# replaced, a dangling link to a removed one is deleted, and a real file or directory is never
# clobbered (it is reported and skipped).
#
# Usage: pnpm claude:link

# Callers invoke this as `sh ./scripts/...`, which ignores shebang flags.
set -e

cd "$(dirname "$0")/.."

# Removes the links in the folder $1 that lead into .agents/ and are dangling.
remove_dangling() {
  for LINK in "$1"/*; do
    [ -L "$LINK" ] && [ ! -e "$LINK" ] || continue
    case "$(readlink "$LINK")" in
      "../../.agents/"*) rm "$LINK" && echo "Removed dangling $LINK" ;;
    esac
  done
}

# Makes $1 a link to $2, never in place of a real file or directory.
write_link() {
  if [ -L "$1" ]; then
    [ "$(readlink "$1")" = "$2" ] && return
    rm "$1"
  elif [ -e "$1" ]; then
    echo "Skipped $1: it is a real file or directory, not a link. Remove it to use the project's." >&2
    return
  fi

  ln -s "$2" "$1"
  echo "Linked $1 -> $2"
}

# Whether the frontmatter of the rule file $1 has `paths:`.
names_its_files() {
  awk '/^---$/ { fences++; next } fences == 1 && /^paths:/ { found = 1 } fences > 1 { exit }
    END { exit !found }' "$1"
}

# pnpm does not put @remix-run/cli in node_modules, it only resolves from `remix`, which needs it.
REMIX_TEMPLATE=$(node -e '
  const { createRequire } = require("node:module")
  const { dirname, join } = require("node:path")
  try {
    const fromRemix = createRequire(require.resolve("remix/package.json"))
    console.log(join(dirname(fromRemix.resolve("@remix-run/cli/package.json")), "template"))
  } catch {}
')
REMIX_SKILL="$REMIX_TEMPLATE/.agents/skills/remix"

if [ -n "$REMIX_TEMPLATE" ] && [ -d "$REMIX_SKILL" ]; then
  rm -rf .agents/skills/remix
  mkdir -p .agents/skills
  cp -R "$REMIX_SKILL" .agents/skills/remix
else
  echo "Skipped .agents/skills/remix: @remix-run/cli is not installed, run pnpm install" >&2
fi

mkdir -p .claude/skills .claude/rules
remove_dangling .claude/skills
remove_dangling .claude/rules

for SKILL in .agents/skills/*/; do
  [ -f "${SKILL}SKILL.md" ] || continue
  NAME=$(basename "$SKILL")
  write_link ".claude/skills/$NAME" "../../.agents/skills/$NAME"
done

for RULE in .agents/rules/*/; do
  [ -f "${RULE}RULE.md" ] || continue
  NAME=$(basename "$RULE")
  if names_its_files "${RULE}RULE.md"; then
    write_link ".claude/rules/$NAME" "../../.agents/rules/$NAME"
  elif [ -L ".claude/rules/$NAME" ]; then
    rm ".claude/rules/$NAME"
    echo "Removed .claude/rules/$NAME: the rule names no paths"
  fi
done
