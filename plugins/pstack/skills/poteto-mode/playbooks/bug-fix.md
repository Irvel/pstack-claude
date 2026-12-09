### Bug fix

**You own this task. Reproduce, diagnose, fix, verify.**

Be scientific. Every shipped line traces to runtime evidence. Belt-and-suspenders that "might help" is a hypothesis, not a fix — revert what evidence refutes. The smallest change the evidence justifies ships, nothing more.

1. **Reproduce it yourself** on the real surface (project verification skill, CLI, browser, or focused repro command). Ask the user to reproduce only with a specific reason your tools cannot reach the target. If it won't reproduce directly, tighten conditions or instrument until it fires.
2. **Binary-search the cause.** Form candidate hypotheses and rule them out with runtime evidence until one survives. Use `how` to trace the subsystem and `why` for regression history. Add temporary logging/instrumentation when state is unclear — don't guess. Confirm the surviving *mechanism* with runtime evidence before designing the fix.
3. **Plan and implement the fix.** If it crosses a function or module boundary — or changes interfaces, ownership, schema/migrations, concurrency/transaction guarantees, or routing contracts — run `architect` first. Implement the smallest root-cause fix (and fix sibling instances of the same fault). Remove any temporary instrumentation.
4. **Verify on the same surface.** Confirm the original repro now passes and quote decisive failing-then-passing output. "Inconclusive" or wrong-surface is not a pass. Unit tests show branch behavior, not bug absence.
5. **Fresh-eyes check** (for non-trivial fixes, multi-file edits, or any change touching security/data-integrity invariants). Spawn `pstack-reviewer` with the bug report, root cause, diff, and repro command to check for missed edge cases, broken callers, or regressions. Fix verified findings and rerun verification.
6. **If shipping a PR**, run `playbooks/opening-a-pr.md`.

**Reply:** what was broken, root cause, fix, exact before/after verification output, and any reviewer findings resolved.
