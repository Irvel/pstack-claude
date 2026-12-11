# pstack (unified frontier edition)

Single-source-of-truth fork of `pstack` (`Irvel/pstack-claude`) streamlined for frontier models across **Claude Code**, **Codex**, and **Antigravity**.

## What's different from upstream

- **One shared skills tree across Claude Code, Codex, and Antigravity:** All 27 skills and 22 playbooks live in `plugins/pstack/skills/` with thin per-runtime tool references (`references/claude-tools.md`, `references/codex-tools.md`, `references/agy-tools.md`).
- **Prompt-authoritative autonomy & verdicts:** Your prompt overrides skill defaults on autonomy, pushing, rebasing, merging, and review bars. Passing checks and approving bot reviews count as valid verdicts without spawning an extra reviewer.
- **No TDD / test-first sequencing:** Keeps bug reproduction before fixing and real-artifact verification after.
- **Tuned for frontier models:**
  - Implements focused features and bug fixes directly in the lead session; delegates only disjoint parallel slices, `/swarm`, or `/arena`.
  - No automatic self-review subagent gate: `pstack-reviewer` is opt-in (only used when explicitly invoked via `/interrogate`, `/blast-radius`, `/no-comments`, `/arena`, `/no-prose`, or requested by the user).
  - Collapses all 24 `principle-*` leaf skills into `skills/poteto-mode/references/principles.md` + inline summaries in `poteto-mode/SKILL.md`.
  - Strips checklist theater (4-item `n/a` throughput checkpoints, formulaic restatements, mandatory `/deslop` + `comment-sicko` rituals, unasked PR creation).
  - Slims the catalog to 27 focused skills and 3 clean agents (`poteto-agent`, `pstack-reviewer`, `pstack-researcher`).

## Install & update

### Claude Code
```sh
/plugin install pstack --marketplace Irvel/pstack-claude
```
(Or `claude plugin update pstack@pstack-claude` after pushing updates to `Irvel/pstack-claude`.)

### Codex
Point your Codex plugin marketplace to this repo (uses `.agents/plugins/marketplace.json` → `./plugins/pstack`).

### Antigravity
```sh
node tools/install-agy.mjs
```
This stages `plugins/pstack` with Antigravity agent `tools:` frontmatter (keeping skill and agent prompt bodies single-source-of-truth), runs `agy plugin validate --strict`, and installs into `~/.gemini/config/plugins/pstack`. Optional per-agent model overrides (`inherit`, `flash_lite`, `flash`, `pro`) are read from `~/.config/pstack-ports/antigravity-models.json`.

## Validate
```sh
node tools/validate-skills.mjs plugins/pstack/skills
claude plugin validate plugins/pstack
agy plugin validate plugins/pstack --strict
node tools/install-agy.mjs --dry-run
```
