# Claude Code tool mapping

- **Subagents:** `Agent` tool (`run_in_background: true`). Plugin agents register under the `pstack:` namespace (`pstack:poteto-agent`, `pstack:pstack-reviewer`, `pstack:pstack-researcher`). Pass file pointers rather than inlined context.
- **Isolated workspaces:** `isolation: "worktree"` on `Agent` (or a manual `git worktree add`).
- **Task list:** `TaskCreate` / `TaskUpdate` (or `TodoWrite` when enabled).
- **Ask the user:** `AskUserQuestion`.
- **Loops / wakeups:** `/loop` in dynamic mode (or `ScheduleWakeup`). Never poll with shell `sleep`.
- **Project verification skills:** `.claude/skills/verify/` (or `.agents/skills/verify/`), falling back to the `run` skill or direct CLI/browser execution.
- **Transcripts:** `${CLAUDE_CONFIG_DIR:-$HOME/.claude}/projects/`.
- **Instructions file:** `CLAUDE.md` (or `AGENTS.md`).
- **Validation:** `claude plugin validate <plugin-dir>`.
