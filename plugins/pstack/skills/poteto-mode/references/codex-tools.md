# Codex tool mapping

- **Subagents:** `spawn_agent` with `model` / `reasoning_effort` as configured in `~/.codex/config.toml` (or inherit the session model). Use `wait_agent` to collect results; `send_input` to follow up; `close_agent` to clean up.
- **Isolated workspaces:** `git worktree add` per concurrent writer.
- **Task list:** `update_plan` (or an uncommitted `todo.md` / `.audit/<slug>.todo.md`).
- **Ask the user:** `request_user_input` (when available) or ask directly.
- **Loops / wakeups:** background watcher commands or scheduled checks; never poll with shell `sleep`.
- **Project verification skills:** `.agents/skills/verify/` (or `.claude/skills/verify/`), or drive the app directly via shell/browser tools.
- **Transcripts:** `${CODEX_HOME:-$HOME/.codex}/sessions/`.
- **Instructions file:** `AGENTS.md`.
