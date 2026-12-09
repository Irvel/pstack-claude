---
name: swarm
description: "Fan out N parallel workers, drain them, and return one consolidated report. Use for /swarm, 'swarm this', or parallel coverage, races, gauntlets, and multi-slice exploration."
---

# Swarm

Track the phases in your runtime's task-list tool: Frame, Fan out, Aggregate, Report.

## Phase A: Frame

1. State the done predicate and the artifact or report the swarm must return.
2. Choose the shape: partition into disjoint slices, race N workers on identical briefs, or mix both. For a race, declare `first pass`, `rank all`, or `best-of` up front.
3. Choose the agent type per slice:
   - Read-only coverage/audits/verification → `pstack-researcher` or `pstack-reviewer` (shared/inherited workspace).
   - Concurrent file writes → `poteto-agent` in an isolated branch/worktree so each worker gets its own checkout.
   - Pick a model tier that fits the job (use a lighter model for mechanical lookups/checks when available).
4. When workers verify or measure commits, include the exact commit SHAs and measurement method (sample count, unit, order) in every brief.

## Phase B: Fan out

Spawn all N subagents in parallel in one turn.

Every brief must stand alone: goal, scope, exact slice or race arm, how to verify, and what to report. Require reports to use `PASS`, `ISSUES`, or `BLOCKED` with concrete evidence. A worker that finds defects lists every defect it can prove, not only the first.

If a worker drops out, proceed with N-1 and note it. Recover diffs from any isolated worker before removing or killing it.

## Phase C: Aggregate

Wait for results using your runtime's native subagent completion notification or wait tool — never poll with shell `sleep`. Drop any result missing required SHAs/evidence and respawn once; after a second miss, record a gap (a gap is not a pass). Apply the declared race rule or verify all slices are covered. Do not paste raw worker dumps.

## Phase D: Report

Return one consolidated report: result table, issue one-liners with evidence, gaps/dropouts, and race rule if used.
