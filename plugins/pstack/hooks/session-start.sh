#!/bin/sh
set -eu

runtime="${1:-}"

case "$runtime" in
  agy)
    sheet="$HOME/.gemini/config/pstack-models.md"
    ;;
  claude)
    sheet="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/pstack-models.md"
    if [ -n "${CLAUDE_PROJECT_DIR:-}" ]; then
      root=$(git -C "$CLAUDE_PROJECT_DIR" rev-parse --show-toplevel 2>/dev/null) || root=$CLAUDE_PROJECT_DIR
      [ ! -f "$root/.claude/pstack-models.md" ] || sheet="$root/.claude/pstack-models.md"
    fi
    ;;
  codex)
    sheet="${CODEX_HOME:-$HOME/.codex}/pstack-models.md"
    ;;
  *)
    echo "session-start.sh: unknown runtime '${1:-}' (expected agy, claude, or codex)" >&2
    exit 2
    ;;
esac

if [ -f "$sheet" ] && [ -r "$sheet" ] && grep -qx 'session hook: off' "$sheet"; then
  [ "$runtime" != agy ] || printf '{}\n'
  exit 0
fi

if [ "$runtime" = agy ]; then
  LC_ALL=C awk -f ./hooks/json.awk -f ./hooks/agy-context.awk ./hooks/session-start-agy.md
  exit 0
fi

cat "${CLAUDE_PLUGIN_ROOT}/hooks/session-start-context.md"
