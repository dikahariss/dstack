# finishing-development-branch — changelog

- **0.5.3** — 2026-12-16: the base is a local branch name and the merge runs only when HEAD is on one; ignored files are listed whatever the git config says, with edits git was told to hide; full UAT is for work with acceptance criteria.

- **0.5.2** — 2026-12-16: `WORKTREE_PATH` is recorded before the `cd`, so cleanup runs at all; files git never stored, ignored ones included, are listed and need the user's answer before anything removes them; the base branch comes from the plan, the PR or origin/HEAD; detached HEAD has its push form.

- **0.5.1** — 2026-09-28: branch review: the drift gate requires the sign-off `/writing-specs`' amend rule names and its list is marked open; Step 7 runs after a merge or a PR (named by action, not option number), reports follow-ups instead of doing them inside the wrap-up, and routes standing rules through `/learning-from-sessions`' recurrence bar; the judgment-call sentence names all three calls.

- **0.5.0** — 2026-09-28: merge-time spec drift gate for an `AGREED` `Implements:` spec, and a three-line replanning check after merge or PR (SDD review 2026-09-28).

- **0.4.3** — 2026-09-04: description says what the skill produces and when to open it, never the workflow (ADR-0031, plan Task 10): 45 words; quoted trigger phrases kept.

- **0.4.2** — 2026-09-04: `eval/cases.jsonl` added — 3 behavioural cases, each a prompt plus the anti-pattern it must not produce.

- **0.4.1** — 2026-09-04: version history moved from the body to this file (ADR-0031 §3); no body semantics changed.

- **0.4.0** — Step 1 gains a second gate: read the branch diff before offering
  any option. The owner reported generated code arriving padded with comments
  that narrate it, which reads as machine-written and costs credibility at
  senior level; the last gate before merge is where that has to stop.
- **0.3.2** — ADR-0030 catalog review (list openness, consistency); panel-verified, see the 2026-08-14 review workflow.
- **0.3.1** — ADR-0030 list openness: the common-mistakes list is open; the four end-of-branch options are closed by design.
- **0.3.0** — Managed-worktree cleanup is scoped to `.worktrees/`, `worktrees/`,
  or whatever directory `/using-git-worktrees` selected this session, replacing
  a hard-coded inherited global path that does not exist here. The guard against
  removing a harness-owned worktree is unchanged. Same release reciprocated
  `/test-driven-development` 0.6.0: Step 1 requires `/running-uat` PASS
  evidence for user-visible work before the merge/PR menu — tests green alone
  no longer qualifies the branch.
- **0.2.0** — calibration: deterministic-dominant (ADR-0025; side_effects
  external, the exact bash is the value). Named the bounded judgment
  (confirm the base branch when `merge-base` is ambiguous). Hardening
  (v3 plan): added Cross-references; normalised headings to dstack voice.
- **0.1.0** — Initial. Cleanup is scoped to worktrees this catalog's own
  worktree skill created, so a harness-owned worktree is never removed.
