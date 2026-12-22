# managing-version — changelog

- **0.2.4** — 2026-12-22: `version.sh` answers `--help`; the subcommand table became one line that points at it; called through `dstack run`, with the direct call as the fallback (ADR-0034).

- **0.2.3** — 2026-12-16: called through `<skill_dir>` from the project root; `set` no longer creates a second VERSION; zero-padded parts bump correctly; a project without VERSION has a path.

- **0.2.2** — 2026-09-04: `eval/cases.jsonl` added — 2 behavioural cases, each a prompt plus the anti-pattern it must not produce.

- **0.2.1** — 2026-09-04: version history moved from the body to this file (ADR-0031 §3); no body semantics changed.

- **0.2.0** — Renamed `version` → `managing-version`. A single generic noun
  collided with the frontmatter `version` field in docs and search. Triggers
  unchanged.
