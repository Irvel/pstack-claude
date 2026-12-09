### Worktree and simulator cleanup

1. Snapshot and audit. Record `df -h /`, then run `scripts/worktree-audit.sh [-b <pr-base-ref>] [repo-path]`. Without `-b` it checks `MERGED` against `origin/HEAD`, so pass `-b origin/<branch>` when PRs target another branch. It reads paths from `git worktree list`, never hand-typed. It classifies each worktree by size, age, merge state, uncommitted work, and PR state, then suggests a bucket. No row proves deletion safe on its own.
2. The bucket is advice, not permission. Active sessions/conversations are the real artifact; cross-check every candidate against active sessions before removing anything.
3. Verify usage before deleting. For any ambiguous worktree, use `pstack-researcher` (checking your runtime's scoped transcripts or active conversation list) to verify whether a live session owns it.
4. Pause on irreversible loss. `wip:N` is N tracked uncommitted edits. Show the diff and get explicit authorization first. `scratch:N` is untracked throwaway — name the files before deleting. Deletion always requires explicit authorization.
5. Prune the confirmed set. Per path, `git worktree remove --force <path>`. If the dir survives on ignored build artifacts, `rm -rf` it, then `git worktree prune`. Branch refs survive, so no commits are lost. Confirm with `df -h /` and re-list.
6. Simulators and other reclaimers. `xcrun simctl --set testing delete all`, `xcrun simctl delete unavailable`, and `xcrun simctl runtime list` then `runtime delete <id>` for old runtimes. More when needed: Xcode `DerivedData`, `iOS DeviceSupport`, and package caches (pnpm, uv, brew, yarn). Clear only caches the user approves.

This is the one playbook that deletes user state with no code review to catch a slip, so the gates above are the review.

**Reply:** `df -h /` before and after with space reclaimed, the worktrees pruned, and a one-line reason for each held back (in-use by which chat, or uncommitted work).
