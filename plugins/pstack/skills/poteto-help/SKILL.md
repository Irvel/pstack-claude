---
name: poteto-help
description: Guides users through pstack, /poteto-mode, and picking the right skill or playbook for a task. Type /poteto-help with a question.
---

# Poteto help

Answer the user's question about pstack, hand them a prompt they can send, and link the relevant skill file. For a help question, don't start the task — let the user send the prompt.

A message that asks for work (such as "use pstack to fix this bug") is not a help question: read [`poteto-mode`](../poteto-mode/SKILL.md) and do the work under it.

## Get set up

1. Install from the unified repo (`Irvel/pstack-claude`) via your runtime's plugin installer (Claude Code marketplace, Codex plugin config, or `node tools/install-agy.mjs` for Antigravity).
2. Start a new conversation and invoke `/poteto-mode` with a goal, your preferred autonomy level, and a concrete done check.
3. Optional model routing: configure per-role model overrides in your runtime (or `node tools/install-agy.mjs` for Antigravity).

If quota usage is a concern: save `/poteto-mode` for non-trivial tasks, route `pstack-researcher` to a lighter model, and skip opt-in fan-out skills (`/arena`, `/swarm`) unless genuinely needed.

## Pick a skill

The default entry point is `/poteto-mode`, which routes to playbooks and calls other skills as needed. Invoke a skill directly when you want a specific workflow:

| The user wants to | Skill |
| --- | --- |
| Run a non-trivial task with rigor and real-artifact verification | [`/poteto-mode`](../poteto-mode/SKILL.md) |
| Confirm the agent understood a messy or ambiguous goal before starting | [`/in-your-own-words`](../in-your-own-words/SKILL.md) |
| Deepen a prompt before running it (returns prompt, does not execute) | [`/sharpen`](../sharpen/SKILL.md) |
| Learn expert terminology and reframe a problem description | [`/reframe`](../reframe/SKILL.md) |
| Understand how code works or where new code should live | [`/how`](../how/SKILL.md) |
| Trace git/PR history to understand why code is shaped this way | [`/why`](../why/SKILL.md) |
| Explain a change or subsystem plainly (composes `how` + `why`) | [`/teach`](../teach/SKILL.md) |
| Rebuild working context across recent chats and repo state | [`/recall`](../recall/SKILL.md) |
| Catch up on what changed since your last message and open calls | [`/ketchup`](../ketchup/SKILL.md) |
| Check what a diff could break outside itself and prove safety | [`/blast-radius`](../blast-radius/SKILL.md) |
| Sketch types, signatures, and module boundaries before coding | [`/architect`](../architect/SKILL.md) |
| Run an adversarial review where only run-proven findings survive | [`/interrogate`](../interrogate/SKILL.md) |
| Fan out parallel slices, audits, or races and aggregate one report | [`/swarm`](../swarm/SKILL.md) |
| Run competing implementations and graft the best parts (opt-in) | [`/arena`](../arena/SKILL.md) |
| Apply TypeScript type-system discipline to `.ts` / `.tsx` work | [`/typescript-best-practices`](../typescript-best-practices/SKILL.md) |
| Audit and strip unnecessary comments and bad suppressions (opt-in) | [`/no-comments`](../no-comments/SKILL.md) |
| Clean AI tells out of prose (opt-in) | [`/unslop`](../unslop/SKILL.md) |
| Write docs, RFCs, READMEs, PR descriptions, or commit messages (opt-in) | [`/technical-writing`](../technical-writing/SKILL.md) |
| Generate a project-local app verification skill (`.agents/skills/verify-<app>/`) | [`/create-verification-skill`](../create-verification-skill/SKILL.md) |
| Keep an existing verification skill and feature map in sync | [`/maintain-verification-skill`](../maintain-verification-skill/SKILL.md) |
| Vet a benchmark or performance number before trusting or reporting it | [`/benchmark-checklist`](../benchmark-checklist/SKILL.md) |
| Design and run a large, cross-cutting, or unattended workflow | [`/figure-it-out`](../figure-it-out/SKILL.md) |
| Maintain an auditable decision log for long or unattended runs | [`/show-me-your-work`](../show-me-your-work/SKILL.md) |
| Turn lessons from a finished session into skill edits | [`/reflect`](../reflect/SKILL.md) |
| Encode recurring agent mistakes as structural checks/lints/tests | [`/correct`](../correct/SKILL.md) |
| Audit agent-facing markdown and prune prose via blinded ablation | [`/no-prose`](../no-prose/SKILL.md) |
| Find your way around pstack | `/poteto-help` |

Close calls:
- `/how` explains what code does; `/why` explains historical rationale; `/teach` combines both.
- `/interrogate` tries to break the diff; `/blast-radius` checks breakage outside the diff.
- `/swarm` splits work into slices or checks; `/arena` runs competing attempts at one brief and merges the best.
- `/recall` mines across recent conversations and repo history; `/ketchup` covers only the current chat since your last message.
- `/figure-it-out` designs a custom multi-phase run; the Autonomous run playbook drives a single exit predicate.

## Playbooks & principles

Playbooks live in [`../poteto-mode/playbooks/`](../poteto-mode/playbooks/) and are chosen automatically inside `/poteto-mode` (e.g., bug fix, feature, refactoring, perf issue, hillclimb, babysit, shipping, session pickup). Engineering principles live in [`../poteto-mode/references/principles.md`](../poteto-mode/references/principles.md).

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Parallel workers overwrote each other | Give each concurrent writer an isolated branch/worktree. |
| Overnight run stopped or wandered | Give a concrete checkable exit predicate and pair with `/loop`, `schedule`, or `/goal`. |
| Reply claimed success from a green build alone | Ask for the real runtime check or run `/interrogate` / `pstack-reviewer`. |

See [`references/prompting.md`](references/prompting.md) and [`references/recipes.md`](references/recipes.md) for prompt patterns.

## Reply

Lead with the answer. Give at most one example prompt in a code block adapted from `references/recipes.md` when useful, and keep it concise.
