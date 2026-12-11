### Autopilot-full

**One owner carries each PR from build to merge-ready (or merged, when your prompt authorizes shipping), backed by verification on the code that lands.**

A verdict covers one patch and green CI covers one head. Step 4 runs a full verification pass once, and again only for a major change. The patch-id rule in `playbooks/shipping.md` carries a verdict across clean rebases, and every new head needs its own green CI.

1. **Follow the user's prompt gates.** Scope the run to the items in the queue. A request to state the plan is not a go; once the user gives the go, follow the autonomy and merge permissions stated in their prompt.
2. **Spawn one owner per PR, and keep its work recoverable.** Use GitHub CLI (`gh`). From the root session, spawn each owner as a `poteto-agent` subagent in its own isolated branch/worktree that builds, proves the change on the real artifact, opens its PR per `playbooks/opening-a-pr.md`, and addresses CI/review feedback per `playbooks/babysit.md`. Where `babysit.md` defaults to reporting a rebase, the owner rebases its own branch and publishes it with `git push --force-with-lease`.

   Open the PR early so CI and bots run alongside the work. Inspect the diff, strip obvious comments/dead code, and run repo checks for touched paths before the code-ready push and before any later push that needs verification. Rebase onto current trunk and report the code-ready head before verification. Fix rounds stay on that base unless trunk conflicts, breaks CI, or lands a concurrent change to the same files.

   Assume a session can be interrupted. Keep the root session's subagent registry and decision trail in a root-owned path outside every worker's worktree/branch workspace (for example `.audit/autopilot-<run-slug>.tsv` in the root workspace or your runtime's root scratch directory), so cleaning up a worker never deletes the record. Record each spawned subagent's ID, branch, state, and expected runtime. Each owner pushes its branch early and pushes each finished unit before starting the next. Force-push only your own branch with `--force-with-lease` pinned to the SHA you last pushed; if someone else pushed to the branch, stop and report to the root.
3. **Run owners in parallel off trunk, never stacked,** so each PR lands on its own.
4. **Verify once at code-ready.** Passing CI and real-artifact verification (plus any approving bot review or review bar required by the repo or the user's prompt) count as a verdict at the code-ready head. Re-run full verification only for new behavior, a redesign, or a large new diff; a rebase, conflict resolution, or minor fix needs at most a single check at the new head, and a wording-only change needs none.

   Block a PR only for a concrete, reproducible problem introduced by the diff (a failing check, a real user-facing bug, or a wrong shipped doc). Pre-existing issues on trunk go in a follow-up unless the PR copies or newly reaches them.
5. **Merge or hand off per the prompt.** Once verified and green on current trunk, merge (when the prompt authorizes merging) or hand off as merge-ready. Right before merging/hand-off, fetch trunk and rebase only when trunk conflicts, touches the same files, changes which checks run, or breaks a caller/dependency; otherwise proceed without burning an unnecessary CI cycle. If trunk forces a third rebase past merge prep, hold and report to the root to sequence colliding work.
6. **Run the root layer.** Anything that loosens a gate (a raised budget or allowlist entry) needs explicit verification and a note in the trail. Remove disabled or soft-failed checks rather than leaving them broken.

   During long runs, use your runtime's loop/schedule tool (e.g., hourly tick) until delegated work finishes. Each tick checks active agents by side effects (commits, pushes, trail rows), answers any blocked agent, and replaces stuck agents. Catch the user up via the **ketchup** skill only when state changed.
7. **Stand down at once on the user's stop.** Send a zero-writes hold to every owner and report current status.

**Reply:** catch the user up per the **ketchup** skill, covering each PR's state and verdict, what merged or is merge-ready, any gate changes, open items, and parked follow-ups, with links to each PR and the trails.
