### Refactoring

**You own the contract. The structure changes. The behavior does not.**

If cleanup reveals a missing feature or real bug, split it out and land the structural change first against the pinned contract. Large or cross-cutting structural work belongs to `figure-it-out`.

1. **Pin the behavior contract first.** Trace the affected subsystem, then confirm existing behavior coverage or add a characterization check/snapshot/equivalence script before moving structure. Typecheck and lint alone are not a pin.
2. **Name the target structure.** Identify what is missing (domain model, cleaner boundary, collapsed layers) and confirm the reshape removes branches, invalid states, or reader load rather than adding indirection. If it crosses module boundaries, run `architect` first.
3. **Subtract before you add.** Delete dead code, collapse one-caller wrappers, drop redundant validators, and remove orphan references before introducing the new shape. Revert speculative cleanups that don't earn their place.
4. **Move in small behavior-preserving steps**, keeping the pin green after each step. For internal API reshapes, migrate every caller and delete the old API in one wave (no compatibility shims). Spot-check renames in strings, configs, and docs. Use `poteto-agent` in isolated branches/worktrees only when mechanical sweeps split cleanly into parallel slices.
5. **Prove behavior is unchanged** on the real artifact (equivalence script diffing old vs new outputs, baseline replay, or live smoke run).
6. **Check reader load & fresh-eyes review.** Confirm the diff genuinely lowers reader load; revert parts that don't. For non-trivial refactors, spawn `pstack-reviewer` to verify no callers or subtle behaviors broke.
7. **If shipping a PR**, order commits (subtraction, then reshape, then cleanup) and run `playbooks/opening-a-pr.md`.

**Reply:** what structure changed, the behavior pin, equivalence proof, reader-load delta, and anything reverted.
