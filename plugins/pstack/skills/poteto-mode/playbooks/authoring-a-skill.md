### Authoring or modifying a skill

**You own the skill's voice.**

1. Place project skills under `.agents/skills/<name>/SKILL.md` (or `.claude/skills/<name>/SKILL.md`), or edit the source repository directly — never edit installed plugin caches.
2. Validate the skill: frontmatter has `name` and `description`, referenced files exist, cross-skill links resolve. Validate plugins with `claude plugin validate` and/or `agy plugin validate --strict`.
3. Test cases if structural. Skip if subjective.
4. If shipping a PR, run `playbooks/opening-a-pr.md`.

When in doubt, delete. Keep only prose that changes a decision. Tell it to do the thing and skip the reason unless the rule is confusing without one. Point at structural sources (types, lints, config) instead of repeating them in prose. Delegate to other skills by path; don't restate.

**Reply:** summary of the skill, key design decisions, validation notes.
