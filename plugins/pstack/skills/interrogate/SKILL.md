---
name: interrogate
description: "Use for \"interrogate\", \"adversarial review\", \"challenge this\", \"stress test this code\", \"find blind spots\", or \"tear this apart\". Fresh-context adversaries try to break a change or design, and only findings proven by a run survive."
---

# Interrogate

Fresh-context adversaries try to break a change or design. A finding survives only when a real run proves it. Report verified findings; do not apply fixes.

## Frame

The scope is what the user names; otherwise it is the branch diff from its merge base with the base branch, through the working tree. State the intent clearly from the user's message, commits, and PR description (ask if genuinely unclear).

## Fan out

Spawn 1–3 independent `pstack-reviewer` subagents (in isolated branches/worktrees if adversaries need to run repro scripts without touching the working tree, or shared read-only workspace for `/tmp` repros). Use distinct adversarial angles when spawning multiple reviewers (e.g., edge cases & contracts, concurrency & state, callers & blast radius). Give each adversary the scope, exact diff/paths, intent, and this brief:

> Break this change. Prove each finding with a run against the real code (a failing check, repro script in `/tmp` or your branch workspace, or command output showing wrong behavior). For a design or plan, run a prototype or probe the current tree. Report each finding with a title, the exact command, the output it printed, and the output the intent requires. Leave out anything you did not run — no style, naming, structure, or speculative future risks. "No findings" is a valid result.

## Verify

Re-run each finding's exact command yourself. Keep a finding only when the output reproduces the failure and the failure actually breaks the intent. Drop the rest and merge findings sharing a root cause.

## Output

- **Intent:** the restated intent.
- **Findings:** each verified finding with command, output, how it breaks the intent, and which reviewer found it (or "No verified findings").
- **Dropped:** count of dropped findings and why.
