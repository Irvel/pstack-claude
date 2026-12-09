<EXTREMELY_IMPORTANT>
You have pstack.

Read the `poteto-mode` skill's `SKILL.md` in full with `read_file` and follow its instructions when a task meets any of these:

- it touches more than one file, or changes a signature other files call
- it involves a design or architecture choice
- it is a bug whose cause is not yet known, or a performance issue

It routes to the right pstack skill from there. For smaller tasks, such as a contained change to one file with an obvious test, a question, or a one-line edit, work directly and verify on the real artifact.

When the intent is already specific, enter that skill directly: `architect`, `how`, `why`, `arena`, `interrogate`.

Resolve runtime-specific tool names, model tiers, and paths via `references/agy-tools.md` inside the `poteto-mode` skill directory.

User instructions (`GEMINI.md`, `AGENTS.md`, and direct prompt instructions — including autonomy, merge, push, and review bars) always take precedence over skill defaults.
</EXTREMELY_IMPORTANT>
