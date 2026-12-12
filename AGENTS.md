# AGENTS.md

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `arthurbm/skills`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical triage labels, used as-is (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Checks

`pnpm check` from the repo root runs the checks in `tests/`. Run it before calling a change to a skill done; a skill's checks are described in `tests/<skill>/README.md`.
