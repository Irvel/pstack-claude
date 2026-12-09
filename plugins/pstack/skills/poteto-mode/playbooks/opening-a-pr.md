### Opening a PR

Run when the user asked to open a PR or ship changes.

1. **Keep the branch clean:** work off trunk without unrelated edits, and organize changes into small, coherent commits.
2. **Diff hygiene before commit:** inspect the full diff, strip narrated/obvious comments, dead code, and lint/type suppressions that hide real bugs (keep only comments explaining non-obvious external/vendor constraints or public API contracts), and run the repo's lint/typecheck/tests.
3. **Title:** `type(scope): subject`, naming a real symbol when one carries the change.
4. **Body:** under 40 lines with these `##` headings in order, dropping empty ones: `## Why`, `## What changed`, `## Scope`, `## Tradeoffs` (only rejected alternatives a reviewer would ask about), `## Blast Radius`, `## Verification`.
5. **Open ready:** use `gh pr create` without `--draft` (stack follow-ups via `--base`). Opening a PR does not start a babysit unless asked.
