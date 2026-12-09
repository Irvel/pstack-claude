# Antigravity tool mapping

- **Subagents:** `invoke_subagent` with `TypeName`, `Role`, `Prompt`, `Model` (`inherit`, `flash_lite`, `flash`, `pro`), and `Workspace` (`inherit`, `share`, `branch`).
  - When installed via `node tools/install-agy.mjs`, `poteto-agent`, `pstack-reviewer`, and `pstack-researcher` are registered with native tool access (`read_file`, `edit_file`, `write_file`, `run_command`, `manage_task`).
  - If installed directly without `install-agy.mjs`, Antigravity loads plugin agents without `tools:` as read-only — use `TypeName: "self"` for workers or verifiers that need `run_command`/write/MCP tools, and `TypeName: "research"` for read-only lookups.
  - Wait for subagents by ending the turn (Antigravity wakes you automatically). Follow up with `send_message`; list/kill with `manage_subagents`.
- **Isolated workspaces:** `Workspace: "branch"` (or `"share"`) on `invoke_subagent`. Recover diffs before killing a branch worker.
- **Task list:** `update_steps`.
- **Ask the user:** `ask_question`.
- **Loops / wakeups:** `schedule` (`DurationSeconds` or `CronExpression`) or `/goal`. Never poll with shell `sleep`.
- **Project verification skills:** `.agents/skills/verify/` (or `.claude/skills/verify/`), or drive the app directly via `run_command` / browser tools.
- **Transcripts:** `<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` (and `transcript_full.jsonl`). Use the built-in `conversations` skill to list workspace conversations.
- **Instructions file:** `AGENTS.md` or `GEMINI.md`.
- **Validation:** `agy plugin validate <plugin-dir> --strict`.
