# Merge and restack safety

Use this reference with [Shipping](../playbooks/shipping.md) and before topology changes in [Autopilot-stack](../playbooks/autopilot-stack.md). Keep the watcher responsible for CI and blocker classification. These operations add revision and destination checks so a merge or rebase never hits an unintended commit or base branch.

## Read both pending mechanisms

Use `ship-pr` under `skills/poteto-mode/scripts/watch-pr/`. It owns GitHub transport, parsing, cancellation order, and readback. The watcher and this command share one `LandingRevision` containing the repository, PR number, head OID, base branch, and base OID.

```sh
ship-pr inspect --repo "$owner/$repo" --pr "$pr" > "$record_file"
ship-pr cancel-pending --record "$record_file"
```

Run the command by its full path when it is not on `PATH`. `inspect` emits `kind: inspected` with a parsed landing record, including pending auto-merge/queue state and the merge commit when present. Save that record with the verification evidence. `cancel-pending` rereads current state, disables auto-merge when present, dequeues when needed, and confirms both mechanisms are absent on the same open landing revision.

Only exit 0 with `kind: cancelled` permits the planned topology rewrite. `changed`, `not-open`, and `still-pending` return exit 1 with the observed record. `unavailable` returns exit 1 with the failure. Reconcile mismatches before rewriting rather than overwriting the saved record blindly.

Inspect and cancel each affected PR in the dependency chain before rewriting; leave unrelated PRs alone. If state changes meanwhile, stop and reconcile.

## Preserve concurrent writes and child changes

Capture the remote branch SHA before rewriting with `git ls-remote --exit-code origin "refs/heads/$branch"`, and keep that SHA in the operation record.

After confirming the parent squash landed in the intended destination, fetch trunk and identify the recorded old parent tip on which this child was built. Verify it is an ancestor of the child and inspect `old-parent..child` to confirm the range contains only child work.

```sh
git merge-base --is-ancestor "$old_parent_tip" "$child"
git rebase --onto "$trunk_tip" "$old_parent_tip" "$child"
git push --force-with-lease="refs/heads/$child:$captured_remote_head" \
  origin "HEAD:refs/heads/$child"
```

Run the rebase in a clean worktree for the child, inspect the resulting diff, and run checks at the new head. If the lease refuses the push, fetch and reconcile concurrent work rather than blindly refreshing the lease. Retarget only after pending merge cancellation is verified.

## What the service guards

GitHub's immediate merge head condition is `--match-head-commit` in `gh`, `expectedHeadOid` in GraphQL `mergePullRequest`, or `sha` in the REST merge endpoint. Pass the verified head SHA and observe the base branch immediately before and after.

After a merge, confirm state `MERGED`, the expected final head, the intended base, and a non-null merge commit. Fetch the destination and confirm `git merge-base --is-ancestor "$merge_commit" "$destination_tip"` before advancing.
