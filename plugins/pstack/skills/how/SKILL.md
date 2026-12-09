---
name: how
description: "Use for \"how does X work\", code walkthroughs before changing something, and placement / ownership / layering questions (\"where should this live\", \"which package owns this\", \"is this the right layer\"). Explains subsystem architecture, runtime flow, onboarding mental models. Use why for motivation."
---

# How

Explore the codebase to answer "how does X work?" questions.

If the scope is ambiguous, state your interpretation and explore. The user can redirect.

## 1. Explain

For large or multi-module subsystems, spawn one `pstack-researcher` subagent (for small, localized lookups, read the files directly). Give the subagent the user's question and this brief:

> You are writing an architectural explanation for a senior engineer. Explore the codebase and write an explanation that gives a solid mental model so they can start working in this area confidently. Cite exact file paths and symbols. Read-only access only.

## 2. Present

Present the explanation clearly with concrete file/symbol references. Light edits for conversation context are fine.
