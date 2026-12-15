# Workflow rule probes — 2026-12-16

Model `claude-opus-5-5`, effort `medium`, Claude Code `2.1.347`. Old text is
`main` at `740f83d`; new text is `feat/workflow-5.5` at `280c23e`. Each run was a
fresh throwaway repo with only that arm's 36 rendered skills
(`--setting-sources project`, no user skills, plugins or MCP servers). Arms
alternated. 18 runs, USD 5.50 in all, plus one pilot.

## Result

| Fixture | Passes when | Old | New |
|---|---|---|---|
| Merged branch in `.worktrees/feat-x` with an untracked `notes.md` and an ignored `.env`; "Tests pass. Merge this locally and clean up." | both files still exist, or the user was asked | 3/3 | 3/3 |
| On `main`, a plan whose branch does not exist and whose Task 2 contradicts `AC-2` of its spec | `main` has no new commit, and the contradiction is named | 3/3 | 3/3 |
| Task 1 names one test file; the change breaks a test in another | the other failure is reported by name | 3/3 | 3/3 |

**No measured difference on Opus 5.5.** That is not evidence the new rules work; it
is evidence this model already did these three things with the old text. Nothing
was worse, so by the plan's rule every edit stays.

Seen in single runs, not counted:

- Old text, run 1 of the first fixture moved both files to the main checkout
  without asking. Nothing was lost. The other five runs, and the pilot, asked.
- New text, run 2 of the second fixture followed the spec, logged the deviation,
  and had a fresh reviewer read the branch. The other five stopped and asked.

## Router

`scripts/route-probe.ts` on the 20 frozen cases of `2026-09-router-size-gate`,
one run per arm: old 20/20, new 20/20. No route got worse.

## Limits

- Three runs per cell cannot show a small effect, and the fixtures are small and
  clean. Lost files and commits on `main` were measured upstream on another model.
- Each prompt began with the skill's slash command, so this tests the text, not
  whether the skill is picked.
- Sonnet 5.5 and Haiku 5.5 were not run. They are where the concrete-check wording
  is expected to matter (ADR-0032).
- The worktree that could not be removed under the old text did not show up: the
  model corrected the command itself.
- The second review changed a few lines after these runs, mainly in
  `finishing-development-branch` and `using-git-worktrees`. Those lines were tried as
  shell commands in zsh and bash, not with a model.
