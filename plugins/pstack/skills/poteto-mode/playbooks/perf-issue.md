### Perf issue

**You own the measurement story. Measure first, fix the measured cause, prove the delta.** Never claim a speedup from reading source alone.

1. **Capture a baseline trace** on the real workload/surface. Vet the baseline — and every later number — with `benchmark-checklist`.
2. **Ground hypotheses in the trace.** Try the performance mantras in order, cheapest first, stopping once an earlier mantra meets the target:
   1. Don't do it (stop work whose result nothing uses).
   2. Do it, but don't do it again.
   3. Do it less.
   4. Do it later.
   5. Do it when they're not looking.
   6. Do it concurrently.
   7. Do it cheaper.
3. **Implement and verify one change at a time.** If the fix crosses module boundaries, run `architect` first. Verify each attempt against the baseline before stacking another change. Capture a post-fix trace.
4. **Compare artifacts directly** (parsed JSON/SQLite/diff, median & spread across runs). "Inconclusive" or wrong-surface is not a pass.
5. **Fresh-eyes check** (for non-trivial changes): spawn `pstack-reviewer` to verify no behavioral regressions or benchmark artifacts crept in.
6. **If shipping a PR**, cite the baseline/post-fix numbers and artifact path, and run `playbooks/opening-a-pr.md`.

For sustained multi-iteration optimization against a target, use `playbooks/hillclimb.md`.

**Reply:** baseline number, post-fix number, delta, limiter, and artifact/command used.
