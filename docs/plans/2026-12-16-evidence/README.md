# Evidence for the 2026-12-16 plans

Read on 2026-12-16: dstack `740f83d`, superpowers v6.1.1 → v7.1.0, ponytail 16f2980 → v5.4.0, Anthropic's pages for the 5.5 models.

| File | Holds |
|---|---|
| `superpowers-workflow.md`, `superpowers-discipline.md` | What superpowers changed, its stated reason, the evidence, and dstack's state |
| `ponytail.md` | The same for ponytail, its benchmark, and conflicts C1–C7 |
| `models.md` | What changed from Opus 5 and Sonnet 5 to 5.5, with links; ADR-0030/0031 premises checked one by one |
| `audit-chain.md`, `audit-discipline.md`, `audit-domain.md` | Findings for all 36 skills, with ids, severity and the smallest edit |
| `scripts.patch` | Fixes and regression tests, tested in a clone |

Where a plan and an audit row differ, the plan wins: it was written later and re-tested. The case so far is DBG-2.

## Usage, 2026-09-29 → 2026-12-16

Method: `Skill` tool calls in local Claude Code transcripts, deduplicated by call id, subagents included. Codex: sessions that read a skill's `SKILL.md`. The two are different signals and are not added.

- Claude Code: 71 calls in 33 of 362 sessions (9%). Earlier window: 102 of 462 (22%), an undercount because part had expired.
- Most used: `using-dstack` 17, `writing-plans` 10, `writing-skills` 7, `verifying-before-done` 6, `multi-persona-review` 5, `researching-facts` 5.
- Zero in Claude Code: 20 skills. Also unread in Codex: `classify-issue`, `literature-search`, `literature-trends`, `managing-version`, `modelling-business-processes`, `pdf-to-rag`, `responding-to-review`, `reverse-engineering-video`, `using-git-worktrees`.
- Codex: 65 of 74 sessions read `using-dstack`, 47 `verifying-before-done`, 21 each `test-driven-development` and `researching-facts`, 16 `debugging`.
- Listed by name only, out of 146 listings since 2026-11-16: 115 for `auditing-video`, `classify-issue`, `modelling-business-processes`, `modelling-system-behaviour`, `reverse-engineering-video`; 114 `generating-images`; 108 `learning-from-sessions`; 97 `managing-version`; 93 `dispatching-parallel-agents`.
