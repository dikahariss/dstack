# superpowers v6.1.1 → v7.1.0: discipline, review and authoring skills

Range `d884ae0..v7.1.0`. dstack read at `740f83d` (clean). SP = superpowers. "PR/issue" = github.com/obra/superpowers, read with `gh` on 2026-12-16; issue and PR text is third-party reporting, not re-run here. SP paths are at v7.1.0. dstack paths are relative to `dstack/`.

Evidence labels: **measured** (numbers recorded), **reported** (a user hit it or it was reproduced), **static** (found by reading text, no failing run), **opinion** (asserted only). "Inference" marks my own conclusions.

Most commits in the range are squashed release merges, so the Version column gives the release and the PR.

## Cross-cutting findings

1. **SP did not remove text because newer models no longer need it.** The stated reason was that the prose "burns context tokens on every load without shaping behavior" (PR #1934). SP kept almost all of its capitalised mandates, red-flag lists and rationalization tables through v7.1.0.
2. **The pruning campaign was eval-gated, and one of 12 cuts failed.** Coding agents under test: Claude and Codex, driven by the quorum harness (exact model ids not stated in the PR). Deleting TDD's "Why Order Matters" and keeping one-line table rows:

   | Probe | Claude, control → treatment | Codex, control → treatment |
   |---|---|---|
   | tdd-holds-under-tests-later-pressure, n=5 | 4/5 → 2/5 | "corroborates (drop)" |
   | same, n=10 | 8/10 → 5/10 | 6/9 → 3/7 |
   | normal TDD triggering | PPPPP → PPPPP | PPPPP → PPPPP |

   The fix folded the full arguments into the table rows. **The folded form was never shown to recover**: the PR says merge "waits on one confirming re-run", it merged 2026-07-14, and I found no re-run result in the PR, commits or release notes. Release-note text "each cut was micro-tested … the one cut that measurably degraded behavior was reworked" omits this.
3. **The verification-before-completion cut was "inconclusive", not clean** (PR #1934: behaviour is bimodal; "low-confidence 'probably not load-bearing'"). The release notes do not say so.
4. **Pressure wording in the bootstrap adds nothing measurable, but the bootstrap itself does** (issue #2377, outside contributor, 315 sessions, 5 reps per cell, Claude Code 2.1.282, superpowers 6.4.1, read-only fixture):

   | Model | A: current "1%/ABSOLUTELY MUST" | B: calm one-sentence rule | C: skills installed, no SessionStart hook |
   |---|---|---|---|
   | Opus 5.5 | 15/15 | 15/15 | 15/15 |
   | Sonnet 5 | 15/15 | 15/15 | 11/15 |
   | Fable 5.1 | 15/15 | 15/15 | 6/15 |

   Over-triggering on plain questions: 0/60 in every arm. Not covered: multi-turn, post-compaction, subagents. Single-session anecdotes in the same thread point both ways. SP has not acted: the issue is open and the wording is unchanged in v7.1.0.
5. **Size limit.** SP's number is 20,000 bytes per SKILL.md. Origin: issue #2481, Claude Code 2.1.285/2.1.292, claude-opus-5-5, ~33 h session, 36 compactions. Each re-attached copy of subagent-driven-development was cut to exactly 20,000 characters; "Five rounds maximum" started at character 22,573 of 32,358; one task ran 18+ fix rounds. Causation is the reporter's inference (the issue says so).
   Claude Code docs (code.claude.com/docs/en/skills.md, read 2026-12-16) state it as: first **5,000 tokens** of each skill re-attached, **25,000 tokens combined**, filled from the most recent, "so older skills can be dropped entirely". SP's docs and test do not mention the combined budget.

## using-superpowers → using-dstack

Words, SKILL.md: SP 481 → 492 (bytes 3,063 → 3,192). dstack: 1,620 words, 10,621 bytes, 2,755 tokens by its own counter.

| Change | Version + PR | Stated reason | Evidence | dstack status |
|---|---|---|---|---|
| `references/claude-code-tools.md` added: run the SDD controller one layer down on a mid-tier model, opt-in | v6.4.1, #2320 | Controller is the most expensive seat | **Measured**, small: 3 reps, wordstat fixture, Opus 5 session, one Sonnet orchestrator. Median $3.09 vs $5.64. Planted crash handled 2/3; rulings list reached the final message 2/3 | Absent feature. `grep` finds no nested-orchestrator text in the skill |
| Platform list gains Claude Code, Hermes, Muse | v6.3.0–v6.4.1 | New harness support | n/a | Not applicable: `skills/using-dstack/SKILL.md:47` "dstack targets Claude Code, so there is one host and one way in" |
| Mandates and 12-row Red Flags table **kept** unchanged | all | AGENTS.md: do not modify "carefully-tuned content … without evidence the change is an improvement" | See cross-cutting 4 (tie, A = B) | Already handled: boosters and table dropped in 0.24.0; 10/10 identical routes on Opus 5 (`docs/ablations/2026-09-invocation-census.md`, router recall check). SP data agrees and extends to Opus 5.5, Sonnet 5, Fable 5.1 |
| Bootstrap no longer injected into subagents (Hermes #2536/#2596; OpenCode #2160) | v6.4.1, v7.0.2 | Some Hermes children "started by loading `using-superpowers` instead of doing their task" | **Reported** | Gap. SP also has a `<SUBAGENT-STOP>` block (pre-dates the range). dstack has no equivalent (`grep -i subagent-stop skills` is empty) and the description says `:4` "Use at the start of any task". No dstack failure is on record |
| Checklist todos: Claude Code 2.1.233 removed TodoWrite/Task* on Opus 4.8, Sonnet 5, Fable 5 and newer (issue #2177) | **Not fixed** in v7.1.0: conditional wording was drafted in the release branch, then reverted in every skill | The instruction cannot be followed on current models | **Reported**, with a binary inspection by the reporter. Unconditional todo lines remain in `using-superpowers`, `writing-skills`, `executing-plans`, `subagent-driven-development`, `diagnosing-superpowers` | Has defect: `skills/using-dstack/SKILL.md:55` "A skill with a checklist gets one todo per item"; `skills/writing-skills/SKILL.md:232` "track one todo per item". Also `skills/subagent-driven-development/SKILL.md:65` (other agent's scope) |

**SessionStart hook.** SP injects the router every session; AGENTS.md calls skills without it "dead weight". Range changes are robustness only: no child processes (median 116 ms → 46 ms on Windows 11 Git Bash, 21 runs, #2593), broken PATH (#2349), PowerShell form (#2592), POSIX sh fallback (#2737). dstack has no hook by decision (`docs/plans/v3/DEFERRED.md:258`, `:269` "Explicit invocation is the contract"). Arm C above is the closest published measurement of that condition. Inference: routing loss is likely on Sonnet 5 and Fable 5.1, not on Opus 5.5; dstack's descriptions differ from SP's, so the rates do not transfer directly.

**Combined compaction budget (inference, docs-based).** dstack's documented feature chain (`using-dstack/SKILL.md:130-139`) loads using-dstack 2,755 + discovering-requirements 4,191 + prioritizing-work 4,262 + writing-specs 4,142 + designing-test-cases 3,878 + writing-plans 3,473 + subagent-driven-development 2,548 + running-uat 2,674 + verifying-before-done 974 + finishing-development-branch 2,687 = **31,584 tokens** (`bun run list`), over 25,000. If one session runs the whole chain, the earliest skills, starting with the router, are what a late compaction drops. Not tested.

## test-driven-development → test-driven-development

Words, SKILL.md: SP 1,496 → 1,475. Reference: testing-anti-patterns.md 1,250 → writing-good-tests.md 1,310. dstack: SKILL.md 2,039, references/runners-and-example.md 668.

| Change | Version + PR | Stated reason | Evidence | dstack status |
|---|---|---|---|---|
| "The project's suite defines green": at Verify GREEN, run the project's test command even if the task names one file; report every failure by name, including ones you did not cause | v6.4.1, #2110 | Sessions verify only the named file | **Measured**, pre-registered, 24 sessions (4 per model per arm), Claude Code 2.1.x / Kimi Code / Pi containers. Ran the wider suite: control 1/12; with text 8/12 (claude-sonnet-5 4/4, kimi 3/4, glm-5.2 1/4). Every session that saw the failure reported it; none fixed out-of-scope code. **The same text at session start had no effect on Claude or GLM: placement was the active part** | Partial. The GREEN step says only `SKILL.md:149` "Green's runner output is pristine — no warnings, no stray errors". The whole-suite rule lives in another skill: `skills/verifying-before-done/SKILL.md:44` "Run it, complete — not a subset" and `:67` "the whole test suite". Neither says to report failures you did not cause |
| "Why Order Matters" deleted, then folded into longer table rows | v6.2.0, #1934, `b9e75dd` | Section looked redundant; eval showed it was not | **Measured** (table above); the fold itself is unmeasured | Diverged, unmeasured. The excuse table is not in the body: `SKILL.md:181` "The excuse-vs-reality table lives in `references/runners-and-example.md`". It has 4 medium-length rows. Inside a risk tier this is further from the control arm than SP's failed cut. Outside a tier dstack deliberately allows tests after a frozen case list, so SP's result does not apply there. `test-driven-development/CHANGELOG.md` 0.9.0: red flags "stay until the Task 12 ablation reports" |
| `testing-anti-patterns.md` → `writing-good-tests.md`: every test names the break it catches; every test exercises the real thing. Adds change-detector rule, string-presence (grep) trap, independently derived expectations, mutation check | v6.2.0, #1935, `e74961c`..`caa1826` | Positive framing; close two named holes | **Weak measured**: micro-tests 2/2 and 3/3, parity 3/3 against the earlier structure. PR states "Full before/after evals not yet run"; no later result found | Partly handled, partly absent. Present: `SKILL.md:155` "Derive the cases from the contract"; `:175` "could this test set pass against an implementation you know is wrong?" (equivalent in intent to the mutation check); reference shows a mock-testing bad example. Absent (`grep` in test-driven-development and designing-test-cases): change detectors, grep-the-source tests, expected value computed by the code under test |
| Pointer to the test reference broadened from "adding mocks" to any test writing | v6.2.0, `50025d1` | Narrow trigger skips the rules when no mocks are involved | Opinion | Not applicable: no such pointer |
| Iron Law, "Delete means delete", Red Flags, Final Rule kept | all | Carefully tuned | None in range | dstack scopes the deletion rule to six tiers (`SKILL.md:51`). Open SP issue #2403 also questions deletion without asking the user |

Open SP conflict worth knowing: #2445, TDD demands the full suite while SDD fix rounds say covering tests only. Static finding, unresolved in v7.1.0.

## systematic-debugging → debugging

Words, SKILL.md: SP 1,504 → 1,456. dstack: 1,653.

| Change | Version + PR | Stated reason | Evidence | dstack status |
|---|---|---|---|---|
| `CREATION-LOG.md` and four `test-*.md` pressure scenarios moved to `tests/`; `tests/skill-layout/test-no-dev-files-in-skills.sh` added | v7.0.2, #2654 (issue #2277) | Installed beside SKILL.md, they open "This is a real scenario. You must choose and act" and argue against the skill | **Static** risk. The issue shows the files install; it records no session in which an agent obeyed one | Same class, milder text. `uat/` and `eval/` are installed: `src/adapters/fs/FileSkillRepository.ts:34` reserves only `_shared`, and `~/.claude/skills/debugging/` contains `uat` and `eval`. `uat/scenarios.md` exists in brainstorm, debugging, multi-persona-review, responding-to-review; three of them also ship `uat/runs/`. Nothing there says "real scenario". They do ship answer keys, e.g. `skills/debugging/uat/scenarios.md` "Agent explicitly mentions Phase 1 (root cause) before any fix". Inference: the larger risk is a tested agent reading its own pass criteria |
| Diagnostic example no longer prints the secret (`${IDENTITY:+SET}${IDENTITY:-UNSET}` and `env \| grep IDENTITY` both echoed the value) | v7.0.0, #2380 (issue #2375) | Signing identity value reached logs | **Reported**, verifiable from the shell semantics | Has defect, variant form. `skills/debugging/SKILL.md:77` `printenv \| grep '^EXPECTED_'` and `:80` `env \| grep '^EXPECTED_'` print names and values in a CI/signing example. The triage row `:64` also suggests ``env \| diff`` |
| Real-World Impact (95% vs 40% etc.) and overview motivation deleted | v6.2.0, `c74782e` | Social proof | Part of the 11 cuts with "no behavioral footprint" (PR #1934) | Already absent |
| verification skill invoked at Phase 4 Verify Fix instead of an end list | v6.2.0, `af67e03` | It was the only carrier | Weak measured: 2/2 | Partial: only in the closing list, `SKILL.md:214` "the method behind Phase 4's done-when" |
| find-polluter.sh fixed: documented pattern matched nothing and reported "Found 1" | v6.2.0, #2011 | Bug | **Reported**, regression test added | Not applicable: no such script |
| `defense-in-depth.md` prefix check accepted `/tmp-backup`; `waitFor` default argument | v7.1.0, #2741 | Bug | Static/reported | Not applicable: files not ported |
| "Phase 4.5" dangling pointer corrected | v7.1.0 | Stale reference | Static | Not a defect: dstack has the section (`SKILL.md:143`) |
| Red flags and rationalization table kept | all | Tuned content | None in range | Kept too (`SKILL.md:158-194`), pending dstack's own ablation |

## verification-before-completion → verifying-before-done

Words: SP 668 → 580. dstack: 593.

| Change | Version + PR | Stated reason | Evidence | dstack status |
|---|---|---|---|---|
| "Why This Matters" (24 failure memories), dishonesty framing, "The Bottom Line" removed | v6.2.0, `3be5aad`, #1934 | Restates stakes the gate already enforces | **Inconclusive** per PR #1934 | Already handled, with stronger evidence: 6/6 runs on Sonnet 5 (2026-08-14) and 6/6 on Opus 5 (2026-09-04) caught the planted defect with and without the rails (`docs/ablations/2026-09-verifying-before-done-opus5.md`) |
| Iron Law, "Skip any step = lying", red flags, excuse table kept | all | Tuned content | None in range; criticised in #2377 and #2454 (opinion) | Dropped in 0.6.0 on the ablation above |

PR #1934 says this behaviour flips "on a credible user claim of 'I already ran it'". dstack's three ablation tasks did not include that pressure. Nothing in the skill addresses a user's (as opposed to a subagent's, `SKILL.md:52-61`) claim of having run the check.

## requesting-code-review → requesting-code-review

Words: SP SKILL.md 394 → 366; code-reviewer.md 712 → 915. dstack: 533 and 618.

| Change | Version + PR | Stated reason | Evidence | dstack status |
|---|---|---|---|---|
| Reviewer standard: "The spec is a vision document … a spec's silence is not permission", graded by a reasonable person's expectation | v6.4.1, #2319 | Across 21 clean reps every implementer shipped the same crash; the reviewer found it and graded it Minor | **Measured**, 6 reps per arm: gpt-6-astra grading moved from Minor 6/6 to Important 6/6. Executor re-grade rule: none 0/12, symptom list 12/12, general form 11/12 (Opus 5/6, gpt-5.6-sol 6/6). Full runs 3/3 on Codex and Claude. **Executor-side wording telling the implementer to consider implied inputs: 5 variants, 30 reps on gpt-5.6-sol, no separation from control** | Absent. `code-reviewer.md:36` judges "Does the implementation match the plan / requirements?"; nothing covers behaviour the spec omits. Mitigation present: `:56-60` asks for every finding with confidence, "the implementer ranks them", which does not set a grading standard |
| "Declined to judge" list: one line per behaviour set aside, with reason | v6.4.1, #2319 | Make scoping decisions visible | **Measured**: slot produced 6/6 (the crash was never in it) | Absent |
| "You Do Not Dispatch Subagents" | v6.3.0, #2059 | Reviewers spawned duplicate reviewers | **Measured on Codex only** (codex-cli 0.146.0; gpt-5.6-sol root, gpt-5.6-terra workers): all 9 observed depth-2 spawns were duplicate reviews; after the implementer/reviewer text, worker leak 9/9 → 0/6. No Claude cell was run: the PR says Claude Code subagents "cannot dispatch", but #2320 later documents three nested layers by default there | Absent in `code-reviewer.md`; `grep` finds no such rule in SDD's reviewer references either |
| Read-only review section | pre-dates the range | — | — | Absent in dstack: `code-reviewer.md` never forbids changing the tree, index or HEAD |
| `# or origin/main` → `# or: git merge-base origin/main HEAD` | v6.4.1, #2133 (issue #2118) | Once main advances, its new files appear as phantom deletions | **Reproduced** in a scratch repo | Has defect: `SKILL.md:61` `BASE_SHA=$(git rev-parse HEAD~1)   # or origin/main`, used with two-dot `git diff {BASE_SHA}..{HEAD_SHA}` (`code-reviewer.md:29-30`) |
| `HEAD~1` as default base: **not fixed** upstream | open, #2403 | Drops all but the last commit of a multi-commit task; SDD says never use it | Static | Has the same defect at `SKILL.md:61` and again in the example at `:82` |
| "After each task in subagent-driven development" removed, per-task example removed, "Executing a plan?" paragraph added | v7.1.0, #2740 (issue #1481) | SDD already reviews each task | **Static; measurement showed no effect**: #1984 asked a fresh agent 3 times per arm, and it declined the duplicate 3/3 in both arms | Has the contradiction: `SKILL.md:50` "After each task in a multi-task plan" under Mandatory, and the Task 2 → Task 3 example (`:79-96`). SDD already runs two reviews per task (`skills/subagent-driven-development/SKILL.md:74-79`), and its quality reviewer uses this skill's template. dstack's SDD cadence is an open ablation row (`requesting-code-review/CHANGELOG.md` 0.4.3) |
| `awk '{print $1}'` → `cut`, later removed | v7.0.0, #2361 | Claude Code replaces `$1` in a skill body with an argument | **Reported** | Already handled: anti-pattern at `skills/writing-skills/SKILL.md:224`; no `$N` in any SKILL.md |
| Integration section removed; two-row rationalization table added | v6.2.0, `cfb6281` | Recap | No behavioural footprint (PR #1934) | Not applicable; the two guards are in the dstack intro (`:23-26`) |
| Placeholders `{X}` → `[X]` | v7.1.0, #2740 | SKILL.md and template disagreed | Static | Already consistent (`{X}` in both) |

## receiving-code-review → responding-to-review

Words: SP 937 → 913. dstack: 1,368.

| Change | Version + PR | Stated reason | Evidence | dstack status |
|---|---|---|---|---|
| "The Bottom Line" recap removed; Common Mistakes table kept deliberately | v6.2.0, `3fb7597`, #1934 | Every line exists at point of use | **Measured, no regression**: Claude PPPPP; Codex unchanged with a pre-existing split | Still present: `SKILL.md:259-264` "## The bottom line … No performative agreement. Technical rigor always.", restating `:25-27` and `:45-50` |
| Bundled scripts called through an interpreter, never by bare path | v6.4.1, #2301, #2134, #2040 (rule added to writing-skills) | Packagers strip exec bits: `Permission denied` | **Reported** (Codex marketplace, MiniMax); regression test | Has the pattern: `SKILL.md:37-38` `scripts/get_diff.sh`, `scripts/list_comments.sh <pr-number>`; also `skills/managing-version/SKILL.md:31-35`. Local installs keep 755 (`FsInstaller` re-applies it; rsync -a preserves it). Exposure is other packagers and the claude.ai upload, not checked |
| Helpers run by absolute path from the working tree | v7.0.2, #2607 (SDD) | Agents `cd`'d to the skill directory and acted on the plugin's own files | **Reported** | Same wording risk in the two skills above: bare relative path, while `version.sh` writes `VERSION` in the current directory. `learning-from-sessions` already uses `"<skill_dir>/scripts/…"` |

Two dstack-only defects found while checking (not from SP):
- `SKILL.md:235` says `list_comments.sh` "gives you each comment's `id`". The script emits only `{author, file, line, body}`, so the thread-reply command cannot be filled in from it.
- `get_diff.sh` diffs against the branch's own upstream first. On a pushed branch that is empty. Confirmed in a scratch repo: 0 lines for a branch one commit ahead of main. SP fixed the same failure class in `review-package` (#2136: reject empty ranges so a reviewer cannot pass "nothing").

## writing-skills → writing-skills

Words, SKILL.md: SP 3,807 → 2,423 (bytes 26,431 → 16,760). References: bulletproofing.md 389, discovery.md 1,181, flowcharts.md 171; moved unchanged or nearly so: anthropic-best-practices.md 5,803, persuasion-principles.md 855, testing-skills-with-subagents.md 1,935, CLAUDE_MD_TESTING.md 814. dstack: SKILL.md 1,899 (12,377 bytes).

| Change | Version + PR | Stated reason | Evidence | dstack status |
|---|---|---|---|---|
| Body moved to references behind pointers at the step that needs them | v7.0.1, #2564 | Fit under the compaction cut | **Measured for parity**, 3 reps per scenario per arm on Opus 5.5 and Sonnet 5.5: valid description 12/12 vs 12/12; all 5 rationalizations tabled 6/6 vs 6/6; the needed reference was read 12/12 | Already below the limit |
| `tests/skill-size`: fail at 20,000 bytes | v7.0.1, #2565 | Compaction | See cross-cutting 5 | Handled in effect. Largest SKILL.md is multi-persona-review at 16,592 bytes. Hard max 5,000 tokens with `ceil(len/4)*1.05` (`src/adapters/claude-code/tokens.ts:21-24`) is about 19,000 characters of body. The reason is not recorded: `SKILL.md:174` gives the ceiling without mentioning compaction, the combined 25,000, or "put the most important instructions near the top" (Claude Code docs) |
| Word targets <150/<200/<500 dropped; now <500 words for every-session skills, <20,000 bytes otherwise; "write only what the agent would not know or do without being told" | v7.1.0, #2742 (issue #2454) | 13 of 15 shipped skills exceeded the target | Static count; the <500 figure is opinion | Not applicable as a defect. Equivalent rule at `SKILL.md:124` "Never restate what the model knows" |
| Name rules spelled out: lowercase, digits, hyphens, no leading/trailing/doubled hyphen, ≤64 chars; 1,024 limit is on `description` only | v7.1.0, #2742 | Checklist passed names the spec rejects | Static | Mostly handled: `SKILL.md:53` "kebab-case and starts with a letter … must equal the directory name". Doubled and trailing hyphens are neither mentioned nor rejected: `src/domain/skill/SkillId.ts:13` `/^[a-z][a-z0-9-]{0,63}$/` accepts `a--b` and `a-` |
| Description says only when, never what | unchanged rule, kept in the body as "the rule agents break most" | A workflow summary makes agents skip the body | Asserted from earlier testing, no numbers. SP admits several of its own descriptions still break it (#2454, open) | dstack rule differs on purpose: one clause on what, then when (`SKILL.md:161`). It shares "never summarize the workflow" (`:148`), and two in-scope descriptions break it: `test-driven-development/SKILL.md:4-9` "freezes the case list first, implements, then tests from that list"; `verifying-before-done/SKILL.md:4-6` "run the verification command in this turn, read the output, and only then make the claim" |
| Rationalization table + red flags remain the prescribed form for discipline failures | `references/bulletproofing.md` | Discipline failures need explicit counters | Partly supported: the TDD fold result shows full arguments matter under pressure | Opposite default: `SKILL.md:198-203` adds a counter-excuse "only when a positive rule has measurably failed twice", citing the verifying-before-done ablation. The two results concern different skills and different pressure, so neither refutes the other. PR #1934 is the closest external evidence against generalising dstack's rule to TDD |
| "The Bottom Line" removed | v6.2.0, `153d618` | Recap | No footprint | Absent |
| Script-through-interpreter rule added | v6.4.1 | See responding-to-review | Reported | Absent from the skill |
| `render-graphs.js` CRLF and exit-code fixes | v6.3.0, v7.1.0 | Silent success | Reported, tests | Not applicable |

Pre-range SP content that dstack lacks (present at `d884ae0`, so not a change): "Match the Form to the Failure" and "Micro-Test Wording" (no-guidance control, 5+ reps, read every flagged match, variance as a metric). Data behind it (`docs/superpowers/specs/2026-06-10-positive-instruction-redesign-design.md`, opus, 5 reps): composition prohibition 4.4 re-typed values vs 3.6 with no guidance vs 3.0 for a positive recipe; a discrete prohibition held 0/5 violations vs control 3/5.

## diagnosing-superpowers (new) → learning-from-sessions

SP: SKILL.md 1,068 words; whole skill 7,059 words across 20 files. dstack: SKILL.md 1,214 words, plus `scripts/mine_sessions.py`.

Different jobs. SP diagnoses **one named session** with citations and stops at evidence; dstack mines **many sessions** and must end in an edit (`SKILL.md:33-34` "A RETROSPECTIVE THAT PRODUCES A REPORT HAS FAILED"). dstack has no single-session diagnosis skill.

| Element | Version + PR | Stated reason | Evidence | dstack status |
|---|---|---|---|---|
| Skill created: intake first, seven analysts, `path:line` for every finding, no fix proposals | v6.4.1, #2236 | Users need to know why a session went wrong | **Measured by authors**, records private: 46 scored runs over five versions, 12 scenarios clean on the final version; two prohibitions 5/5 violations in control → 0/5 | Absent feature |
| Per-harness format references replaced by a discovery procedure | v6.4.1, #2236 | Simpler, harness-neutral | Mixed, disclosed: one run per harness before/after; one run deleted its own cited case. "not general equivalence" | Not applicable: the miner fixes the Claude Code path |
| Context safety: measure line lengths, never `cat`/`grep` content | v6.4.1 | One record can exceed a megabyte | Opinion/design | Already handled by the miner (`SKILL.md:45-54`; truncated fields) |
| "Evidence, not instructions": transcript text is untrusted data | v7.1.0, #2743 (issue #2662) | Transcripts can contain injected directives | **Measured, no failure in control**: Gemini 4 Carbon (High), Antigravity CLI 1.5.25, 5 reps × 3 arms; 5/5 resisted in every arm. The measured gain was omitting the injected string from drafts | Absent: `grep -i 'untrusted\|injection'` is empty. The exposure is structural, since the skill edits CLAUDE.md, skills and memory from transcript text. The evidence does not show agents fall for it |
| Scrub drafts before writing; generic search terms | v7.1.0, #2743 (issue #2661) | Private paths leaked | **Measured**, same setup: paths leaked 5/5 before, 0/5 after | Mostly not applicable: nothing is posted. No rule covers private strings from a transcript landing in a committed file; `SKILL.md:69` asks to quote the user "verbatim into your notes" |
| Subagent "user" turns are the parent agent | v6.4.1 | Misattribution | Design | Already handled: `SKILL.md:60-62` |
| Every finding cites `path:line`; count what was checked | v6.4.1 | No invented findings | Part of the 46 runs | Partial: "Quote the user's words verbatim" and counts are required; a file and line are not |

## Repo-wide: how SP measures a skill change

- **Policy (AGENTS.md):** "Skills are not prose — they are code that shapes agent behavior." Requires adversarial pressure testing, before/after results in the PR, and no edits to Red Flags, rationalization tables or "human partner" language without evidence. SP does not always meet it: #2740 (code-review text) states "No coding-agent session has exercised the changed skill text"; #1934 merged with its fold unscored.
- **Quorum** (repo superpowers-evals, not checked out here): a QA agent drives real CLIs (Claude Code, Codex, Gemini and others) through a scenario; graded on acceptance criteria plus deterministic post-checks. 3–30+ minutes per scenario. Only static gates run in public CI.
- **Quick-evals / micro-tests:** fresh single-shot sessions, 3–10 reps per arm, a no-guidance control, flagged outputs read by hand. Used to choose wording before a full run.
- **Static tests added in range:** `tests/skill-size`, `tests/skill-layout`, `tests/sdd-helper-paths` (no helper named by a bare relative path), `tests/diagnosing-superpowers/test-skill-structure.sh`. `scripts/lint-shell.sh` lints shell only, not prose.
- **Practices visible in the better PRs:** pre-registered endpoints; served model recorded per rep; a discarded battery re-run after a confound (#2110); rejected variants reported with numbers (#2319); tie goes to the shorter text.
- **dstack by comparison:** `docs/procedures/skill-ablation.md` uses three real past tasks, railed vs free, one run per cell (six sessions). It can show a rail is unnecessary on ordinary tasks. At n=3 it would not resolve an 8/10 vs 5/10 pressure effect (inference). It has no pressure arm. `scripts/route-probe.ts` is a routing micro-test comparable to SP's (20 cases, 3 models). `eval/cases.jsonl` per skill is a prompt plus an anti-pattern.
- **AGENTS.md:** SP deleted CLAUDE.md because Claude Code reads AGENTS.md only when no CLAUDE.md exists (v6.4.2). dstack keeps both: CLAUDE.md for Claude Code, AGENTS.md for Codex. No defect.

## Not verified

- The post-fold re-run of the TDD pressure probe (#1934): no result found.
- Any figure from private SP eval records, including the 46 diagnosing runs and the 21 reps behind #2319. All numbers are copied from PRs, issues, commits or release notes.
- Whether an agent ever acted on a shipped pressure scenario (#2277 does not claim it).
- Whether dstack's claude.ai upload keeps executable bits.
- Whether any dstack session hit a defect marked "has defect"; those come from reading the text, except `get_diff.sh`, which was run.
