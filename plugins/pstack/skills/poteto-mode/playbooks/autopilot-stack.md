### Autopilot-stack

Run the Autopilot-full playbook, stopping at verified instead of merging (unless the user's prompt explicitly asks to land the stack via `playbooks/shipping.md`).

1. **In place of step 5, stop at verified.** Stop when each PR is verified and green at its current head, then hand the PRs to the user. Every scheduled tick prompt names this file so it preserves the stop-at-verified scope.
2. **Stack a PR only when it builds on another PR.** Base the PR on the parent PR's branch per `playbooks/opening-a-pr.md`. Rebase each PR onto its parent branch and the stack root onto trunk. When a lower PR updates, restack the PRs above it; a PR whose `git patch-id` is unchanged keeps its verdict.

**Reply:** list each PR with its verdict and current head, in place of what merged.
