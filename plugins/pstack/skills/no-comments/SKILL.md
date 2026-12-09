---
name: no-comments
description: "Opt-in comment audit: spawn a fresh reviewer to flag unnecessary comments and lint suppressions, fix accepted root-cause issues, and delete noise."
---

# No comments

Audit comments and lint/type suppressions in scope with fresh eyes, then clean up accepted findings.

## Scope

Use the caller's files or diff; otherwise use the current diff against the base branch (default `main`), including the working tree.

## Keep vs delete rubric

Keep only:
- Legal or license headers.
- Non-obvious behavior forced by an external dependency, platform, vendor, or protocol we cannot change (verified on a live path).
- Doc comments defining a public API contract.
- Issue/RFC links explaining a constraint code cannot express.
- Lint suppressions only when the rule is style-only/faulty (not hiding a real correctness or safety bug).

Delete narration, section banners, commented-out code, and workaround sermons. Flag surprises in our own code (`RESHAPE`) for rename, extract, typing, or root-cause fix instead of explaining them away in prose.

## Steps

1. Spawn a report-only `pstack-reviewer` subagent with the scope and the rubric above.
2. Review the report: reject scope escapes or false flags, and verify any `IMPORTANT` / `do not remove` claim against the code or `why` before deleting or keeping.
3. Apply accepted deletions directly. For accepted `RESHAPE` flags or bug-hiding lint suppressions, implement the smallest in-scope root-cause fix (run `architect` first if a fix crosses module boundaries). Report out-of-scope root causes open.
4. For genuine constraint comments ("do not change wording", "keep in sync with X"), prefer encoding the constraint in a type, test, or lint check if cheap and in scope; otherwise note it clearly.
5. Report deletions, kept exceptions, root-cause fixes, and any open out-of-scope issues.
