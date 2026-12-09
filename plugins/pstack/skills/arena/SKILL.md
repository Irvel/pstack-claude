---
name: arena
description: "Opt-in bakeoff: spawn N parallel candidates at the same task, pick a base, and graft the strongest parts of the others into it. Use when the user asks for /arena or a high-stakes, one-way-door design warrants comparing competing implementations."
---

# Arena

Track the phases in your runtime's task-list tool (Frame, Fan out, Judge, Pick, Graft, Verify).

## Phase A: Frame

Every candidate gets the exact same brief, so the brief is the contract.

1. State the artifact each candidate must produce.
2. Derive 3–6 concrete, gradeable rubric criteria for success on *this* task. Keep the rubric for judging — candidates see only the task brief.
3. Choose N runners (default 2–3 `poteto-agent` subagents). When all runners share a model family, emphasize distinct design directions or constraints in the brief rather than claiming cross-vendor diversity.
4. Give each candidate an isolated workspace (isolated branch/worktree or its own directory under `/tmp/arena-<slug>/candidate-<n>/`).

## Phase B: Fan out

Spawn all N `poteto-agent` subagents in parallel in one turn. Give each the task, paths to shared grounding, its isolated output location, and instructions to produce the artifact plus a short rationale naming the alternatives it considered and rejected.

If a candidate drops out, proceed with N-1 and note the dropout.

## Phase C: Independent judge

After candidates complete, spawn one report-only `pstack-reviewer` subagent (optionally `Model: "pro"`) with the rubric and anonymized candidate paths (`candidate-1`, `candidate-2`, ...). It scores each candidate criterion-by-criterion and recommends a base. (Disclose if judge and candidates share the same model family.)

## Phase D: Pick a base

Read every candidate end to end. Score each against the rubric criterion-by-criterion and compare with the judge. Pick the base a future maintainer can extend most easily without breaking invariants; on a tie, prefer the cleaner boundary or smaller API.

## Phase E: Graft

Inspect losing candidates for 1–2 specific ideas worth porting into the base. Fold grafts in coherently by hand — don't paste mechanically. If candidates converged on one shape, ship the consensus shape with no graft. If they wildly diverged, Phase A was under-specified: reframe and rerun.

## Phase F: Verify

Verify the synthesized artifact on the real surface before finishing. Recover all chosen changes before killing branch subagents.

## Outputs

The synthesized artifact plus a short synthesis note: chosen base and why, judge verdict, each graft and source candidate, what was rejected, dropouts, and verification output.
