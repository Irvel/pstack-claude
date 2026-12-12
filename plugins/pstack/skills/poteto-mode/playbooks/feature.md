### Feature

**You own the design, implementation, and proof.**

1. **Trace the affected subsystem** so you know existing conventions, callers, and invariants.
2. **Design the shape.** Name the core data shape and organizing structure (typed model, discriminated union, table/registry, or state machine over scattered booleans) before writing logic. For work crossing module boundaries, run `architect` first. Only use `arena` when the user asks for competing attempts or a one-way-door design genuinely warrants it.
3. **Implement.** Write the code directly when the work is focused or tightly coupled — you already hold the full conversational intent and codebase context. Fan out to `poteto-agent` subagents in isolated branches/worktrees only when work genuinely splits into independent, disjoint slices. Port shared-primitive improvements to all consumers and verify each.
4. **Verify on the matching surface.** Run the real feature, checks, and tests. "Inconclusive", mocks, or "it compiles" is not proof.
5. **Fresh-eyes verification.** Before declaring a non-trivial feature done, spawn `pstack-reviewer` with the original goal, exact diff, and verification commands to check edge cases, contract mismatches, and callers outside the diff. For contested or high-risk designs, run `interrogate`. Fix verified findings and re-verify.
6. **Clean commits / PR (when requested).** Keep commits small and ordered so each slice is verifiable. If shipping a PR, run `playbooks/opening-a-pr.md`.

**Reply:** what changed, key design choices/tradeoffs, verification evidence, and any open decisions.
