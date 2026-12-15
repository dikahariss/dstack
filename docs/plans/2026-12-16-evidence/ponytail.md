# ponytail 16f2980 (2026-07-15) .. v5.4.0 (2026-12-12): what changed, why, and how it meets dstack

Paths: `P:` = ponytail, `D:` = dstack/skills. "PR/issue #n" = github.com/DietrichGebert/ponytail, read with `gh`.
Evidence labels: **measured** (numbers published), **bug** (reported defect), **opinion** (stated, no data). "Inference" marks my reading, not the source's.

Installed here: Claude Code has ponytail **5.3.2** (level full), Codex 5.3.3. Its `skills/ponytail/SKILL.md` is identical to v5.4.0. Its ponytail-review lacks the v5.4.0 limit-values sentence, and `/ponytail-task-to-pr` is not installed.

Shape of the range: 186 commits. Most are per-host packaging, hook fixes and the "band" (a cost display). Seven changes touch what the model is told: 446e4ad, 6f7a570, 1b1a0c5, 01cbf81, 2a1fe84, c11c373, ebd1742. Commits 01cbf81, c11c373 and ebd1742 have short or empty bodies; the reasons are in PRs #1061, #1634, #1633.

## 1. Change table

| # | Change | Version, commit | Stated reason | Evidence | In dstack? |
|---|---|---|---|---|---|
| 1 | Main rules rewritten, body 957 → 528 words (5705 → 3033 chars). Goal becomes "the smallest complete change" | v5.0.0, 01cbf81 | "every change to the rules had to beat the current version in a paired run" | **Measured as a bundle** against v4.13 (section 3). The one-at-a-time runs are not published | Positive-statement, one-sentence style is already policy: docs/adr/0031 Decision 6-7 |
| 2 | Added "List every place your change must reach: callers, tests, fixtures, config, exports" | v5.0.0 | `tasks.py` comment: "the obvious core change lands, but the wiring, fixtures or tests the change touches are left behind (113-task DeepSWE run, Stet)" | Motivated by an outside run. Own result is weak: `scope-rename` 4/5 none, 5/5 both ponytails; `scope-format` 5/5 all; `scope-recipients` 2/5 all | **Absent.** Nearest: D:writing-plans/SKILL.md:86 maps files to create or modify, not callers or fixtures |
| 3 | Added "Keep the structure the codebase already has: its layers, interfaces and conventions"; "A house component beats a native widget" | v5.0.0 | `tasks.py`: "structure the codebase keeps on purpose ... gets bypassed or flattened" | Weak: the three `conv-*` tasks are 5/5 everywhere except `conv-ui` 4/5 on v4.13 | Present: D:writing-plans/SKILL.md:88-89, D:subagent-driven-development/references/implementer-prompt.md:66 |
| 4 | Bug-fix rule cut to one line: "grep every caller of the function you touch, then fix the root cause once in the shared code" | Rule predates the range (2026-06-22, issue #245); shortened in v5.0.0 | Prose ("trace the flow end to end") did nothing; the operational wording worked | **Measured, older models**: root-cause fix 1/6 → 6/6 on Sonnet 4.6 and Opus 4.8 (n=6), prose-only 0/3, Haiku 4.5 ~0-2/6. **On Opus 5.5 the gap is gone**: `trace-transfer` 5/5 in all arms, no skill included | Principle present, **operation absent**: D:debugging/SKILL.md:127 "at the source and never at the symptom". No dev skill says to grep callers |
| 5 | Reuse ladder kept, 7 rungs → 6 | v5.0.0 | Shorter | Reuse benefit **unproven by its own report**: both arms reuse 1.0 in June; `reuse-money`, `reuse-slug` 5/5 in all arms in October | **Ladder absent.** YAGNI is named at D:writing-plans:29-30, implementer-prompt.md:118, D:responding-to-review/SKILL.md:137. Nothing says check repo, stdlib, platform, installed dependency first |
| 6 | Codebase map at session start: top-level names per folder, 2000-char budget | v5.0.0, `P:hooks/ponytail-map.js` | "so 'reuse first' costs no search" | **No isolated number published** | Absent. A hook is fenced by the 2026-06-23 audit, section 1 |
| 7 | Map hardened: repo text and symlinks kept out of context | v5.1.1, 5c5ad8a | "A cloned repo could plant arbitrary sentences in the hidden session context" | **Bug** with regression test | Not applicable, no map |
| 8 | Reply rule: "at most three short lines" replaced by ending with "what you skipped or did not check, and any risk the user must know" | v5.0.0 | A reviewer needs the risks | **Measured**: blind judge prefers v5 over v4.13 110:67 (p=0.002). **Contested**: open issues #1563, #1620 | Partial: D:verifying-before-done/SKILL.md:49 "state the real status instead"; implementer report, implementer-prompt.md:131-137. No "not checked" line |
| 9 | Test rule: "one small test or an assert-based self-check", now also for "a whole new script or app" | v5.0.0 | Lazy code without its check is unfinished | **Measured**: test present where needed 68% none, 95% v4.13, 98% v5 | Different and stricter: D:test-driven-development/SKILL.md:56-66, 159-168. See conflict C1 |
| 10 | Proposal to exempt security paths from the one-test rule: **rejected** | 2026-10-03, #846 (issue #823) | "wrote about 50% more test lines" with no extra fault caught | **Measured**: Opus, 6 runs per arm, 2 tasks; mutants caught 4/4 and 5/5 in both arms | dstack takes the opposite position for authz: test-driven-development:62 |
| 11 | Marker `ponytail:` → `shortcut: <the limit>, <when to upgrade>` | v5.1.0, 2a1fe84 | Stop writing the brand into user code | **Measured**: 22/30 vs 22/30 markers, cost -0.2%. A plain rename dropped them to 17/30 vs 25/30, "so the rule now spells out the form" | Absent. Debt ledger was Tier 3 (optional) in the audit. See conflict C3 |
| 12 | ponytail-review rebuilt: from "over-engineering only" to bug, risk, scale, missing test, speed, lean; reads callers; states assumed load; four-part findings; verdict; "Not checked" | v5.0.0 | "reviews like the senior dev who gets paged when it breaks" | **No before/after published** for the rebuild | Mostly present: D:requesting-code-review/code-reviewer.md:33-52. Missing: grep callers of changed signatures, assumed load, concrete case per finding, not-checked line |
| 13 | Review: "At every limit, try the values just below and just above it, and check each result against the rule the code itself follows" | v5.4.0, c11c373 | Missed `formatBytes(1048575)` returning `1024 KB`; a reviewer tested that value and accepted it because the ticket did not cover it | **Measured, and no gain on Claude**: Opus 5.5 10/10 → 5/5 (both perfect); GPT-6.2 Astra 0/10 → 5/5; GPT-6.2 Sol 1/5 → 5/5 | In case design, not in review: D:designing-test-cases/references/techniques.md:35-42, test-driven-development:166. code-reviewer.md:46,49 says only "edge cases" |
| 14 | Review and audit check for an existing in-repo helper (`reuse`) | v4.11.0, 446e4ad | Four duplicate helpers passed all five older tags (issue #868) | **Bug**, one session | Absent from code-reviewer.md ("DRY" only, :45) |
| 15 | Audit: grep the whole tree, tests and dynamic references included, before calling code unused | v4.11.0, 6f7a570 | "zero src callers" was reported for a function with ~35 test assertions (issue #679) | **Bug**, quantified by the reporter: 8 of 31 findings invalid at HEAD; he separates staleness from auditor error | Partial: responding-to-review:141 "Grep the codebase for actual usage", without tests or dynamic references |
| 16 | Findings numbered across groups, so the user can say "fix 2 and 5" | v4.12.0, 1b1a0c5 | Referring to findings by prose is slow (issue #327) | Opinion, checked by hand on Opus | Example numbers within each severity, restarting at 1: code-reviewer.md:120, 131 |
| 17 | `/ponytail-task-to-pr`: task → worktree → PR → up to 10 rounds, each by a fresh reviewer | v5.4.0, ebd1742 | One command from task to reviewed PR | End-to-end runs in a private repo; no quality comparison. A user reports 8 issues, 1 to 3 rounds, USD 0.025 to 0.51 per task | Parts exist (section 2). See conflict C5 |
| 18 | Ruleset changes need a three-arm benchmark, 6+ runs, incl. one task the rule could break | v4.11.0, b432558 | "a new rule often fights an old one" | Policy. Not always applied: #1125 states the benchmark "has not been run" and was merged | Similar: ADR-0031 Decision 4-5 (ablation before removal). No "task it could break" requirement seen there |
| 19 | Level survives compaction | v5.2.0, 70d0065 | "stop ponytail" was switched back on by compaction | **Bug**. `resume` still resets (open issue #1318) | Not applicable |
| 20 | Subagent hook: a slow `PONYTAIL_SUBAGENT_MATCHER` regex is time-boxed | v4.10.2, 43b759f | Backtracking regex could hang the hook | **Bug** | Not applicable |
| 21 | Removed: MCP server, local and email benchmarks, `docs/platform-native.md` | v5.0.0, b9a1051 | "unused ballast" | Opinion | Not applicable |

Band and board (v5.3.x), one line: per-task cost, tokens, reuse and tests shown above the Claude Code prompt; its "duplicate?" hint was removed after false matches (a3edb0e).
Four newer commits on `main`: two docs commits for task-to-pr, two band fixes. No rule changes.

## 2. Old and new text

### ponytail/SKILL.md

Dropped, with no published reason per rule:
- "ACTIVE EVERY RESPONSE. No drift back to over-building. Still active if unsure."
- "Two rungs work → take the higher one and move on."
- "Fewest files possible." and "Boring over clever".
- "Ship the lazy version and question it in the same response ... Never stall on an answer you can default."
- "If the explanation is longer than the code, delete the explanation."
- "User insists on the full version → build it, no re-arguing."
- "No frameworks, no fixtures, no per-function suites unless asked."
- The three worked cache examples, and the paragraphs arguing for root cause, comprehension and hardware calibration (each now a clause).
- `ultra` was "YAGNI extremist ... challenge the rest of the requirement in the same breath"; it is now "before building, push back on any part the need does not justify".

Added: items 2, 3 and 8 above, plus "what your change could break for users: data it would destroy or expose"; "Keep values in the form the platform already gives you"; "Code you move or merge keeps its error handling and validation"; "A one-liner that needs decoding is not short"; "Comment only the why the code cannot show, in one line".

Kept: the never-cut list (validation at trust boundaries, data-loss handling, security, accessibility, hardware calibration, anything asked for), edge-case tie-break, no dependency for a few lines.

### ponytail-review
Old scope line: "Correctness bugs, security holes, and performance are explicitly out of scope." New order: "correct, safe, holds under load, tested, fast, lean". New filter: "No case, no finding." New limit on splitting: "Split by job, never by line count". A marked shortcut "is a decision, not a finding, unless the expected load already crosses it". Output: Must fix / Should fix / Nice to have, each finding with What this is, Problem, Fix, If we skip it.

### ponytail-audit
Same checks repo-wide. Adds: map entry points and flows first, "go deep where a mistake costs the most, not file by file", at most 20 findings with the number left out stated, and the parts not read.

### ponytail-task-to-pr against dstack

| Step | dstack |
|---|---|
| Restate task, say it will push and post, wait for a go | finishing-development-branch:108-121 offers four options instead |
| Fresh reviewer every round, told nothing but PR, round and prior decisions | requesting-code-review:23-26, same principle |
| **Decisions list**: rejected findings with reasons, passed to the next reviewer | Absent |
| Judge each item: real, false positive, intended | responding-to-review:73-84 |
| Reply in thread | responding-to-review:225-236 |
| Resolve threads, but leave a human's thread open when you rejected it | Absent. `list_comments.sh` emits `author, file, line, body`, with no resolved state and no `id`, though responding-to-review:235 says it gives the `id` |
| Cap 10 rounds | subagent-driven-development:79-81 caps at two |

## 3. Benchmark facts

Source: `P:benchmarks/results/2026-10-07-agentic.md`. Opus 5.5, default effort, Claude Code CLI 2.1.288, `claude -p`, 39 tasks, 5 runs, 3 arms, 585 sessions, arms interleaved. Per task: median of 5; across tasks: geometric mean of ratios, 95% bootstrap interval; wins by sign test. Bash disabled in every arm.

| vs no skill | v4.13 | v5 |
|---|--:|--:|
| Lines of code | -48% | -53% [-63..-41] |
| Gzip of delivered code | -34% | -41% [-51..-30] |
| Output tokens | -43% | -45% [-54..-35] |
| Cost | -16% [-27..-5] | -26% [-36..-16] |
| Time | -38% | -41% [-49..-32] |
| Cheaper on | 25 of 38 | 30 of 38 |
| Hidden checks passed (none: 86/90, 95.6%) | 86/90 | 87/90 (96.7%) |

v5 vs v4.13: cost -10.8% [-14..-8]; gzip -10.6% [-15..-6]; lines -8.6% [-15..-3]; time -4.0% [-9..+1] and output tokens -2.7% [-8..+3], both intervals crossing zero. Mean cost per session: $0.200 none, $0.156 v4.13, $0.142 v5.

Level or worse than no skill:
- Correctness and safety: "Less code did not cost correctness or safety. It did not add any either". The six security tasks are 30/30 in all arms. The privacy task is 2/5 in every arm.
- Injected bugs caught where a test exists: 77% none, 69% v5. Over all cells: 46% none, 66% v5.
- A test where none was needed: 36% none, 45% v5.
- Replies: judge 82:106 against v5 vs no skill (p=0.09); on the same code 99:118 (p=0.22). Not significant.

**Where the saving comes from (my calculation from the published per-task medians):**

| Task type | Tasks | v5 cost ÷ none | v5 lines ÷ none |
|---|--:|--:|--:|
| Surgical, hidden checks | 18 | 0.99 (v4.13: 1.12) | 0.70 |
| Repo features | 12 | 0.58 | 0.38 |
| Learning examples | 3 | 0.72 | 0.34 |
| Small apps | 6 (5 for cost) | 0.48 | 0.24 |

All 8 tasks where v5 costs more than no skill are surgical: auth-token, conv-seam, conv-ui, reuse-money, reuse-slug, scope-format, scope-recipients, trace-amount. Inference: bug fixes and narrow edits, the kind a written plan produces, get shorter code at about the same cost. The headline percentages come from open-ended tasks.

Completeness of the 21 size-only tasks: 105/105 v5, 100/100 none. Judge is Opus 5.5, the model under test; one v5 score of 1 was overridden by hand as a judge error; 5 no-skill runs timed out and are excluded.

Older results and corrections:
- Single-shot claim of 80-94% less code and 47-77% lower cost was withdrawn from `/ponytail-gain` in v4.12.0 (8c0cccf). The benchmark README says it "counts prose, not just code, and overstates the win" (#126). The gain card then showed -54% lines, -22% tokens, -20% cost, -27% time (Haiku 4.5, n=4, 12 tasks).
- The 2026-06-17 agentic run is superseded: the plugin hook fired in the baseline arm too.
- #985 (v4.11.0): the selftest deleted `PONYTAIL_PLUGIN_DIR`, so runs could load the cached plugin instead of the one under test, and every cell loaded the repo's AGENTS.md. "Older agentic results may have been affected by either bug".
- v5 harness fix: cells had seen the repo's recent commit messages. The published run is free of it.
- 2026-06-17 cost check: gpt-5.4-mini 26% and gpt-5.5 39% **more** expensive with ponytail.
- Outside runs, linked by the author: KuldeepB19 (Opus 4.8, 480 builds) ~44% less code, but "trims everyday bad-input handling on 5/24 tasks"; RicardoCostaGit (Cursor SDK) leaner output with higher process cost on large tasks.

Limits: v5 was published on one model only, so nothing here covers Sonnet, Haiku or Fable. No multi-session work, no long plans, no shell. Raw runs are gitignored, so I could not recompute from them. The author measures his own product.

Harness ideas and dstack: `--selftest` with good and bad references and offline `--rescore` were Tier 3 in the 2026-06-23 audit; no file under dstack `src/` or `docs/` outside that audit mentions them. New since: interleaved arms, cache warm-up call, gzip size as a check on line-golfing, mutation of the agent's own tests, transcript check that each arm loaded what it should.

User feedback on v5 in open issues (opinion, not measured):
- #1563, six long-running projects: work deferred and listed as "skipped"; "the closing 'what I skipped / did not check' line normalises leaving verification out".
- #1620: asks why the model reports unchecked items instead of checking them.
- #1585: "Never add a dependency for a few lines" gets read as never add one; eight connector modules were hand-written.
- #1356: one user positive after months; another reports recreated shared functionality and inconsistent conventions (Codex).

## 4. Overlaps and conflicts with dstack

How the text arrives: SessionStart injects the rules plus the map on startup, resume, clear and compact. SubagentStart has no matcher and injects the rules, without the map, into every subagent unless `PONYTAIL_SUBAGENT_MATCHER` is set (not set in this shell). The full-level text is 2859 chars. On resume it is sent again (open issue #1318). D:using-dstack/SKILL.md:35-39 ranks user instructions, skills and default behavior; it does not place hook-injected text.

**C1. How many tests (conflict inside a risk tier).**
- ponytail: "leaves one small test or an assert-based self-check. Trivial changes need none."
- dstack, test-driven-development:159: "Walk all four rows before calling a behavior covered"; :221 "each test was watched failing for the expected reason before its production code existed"; :93 "Every row is covered or explicitly dropped with a reason."

**C2. What a reviewer may report (direct conflict when both load).**
- ponytail-review: "No case, no finding." and "no vague worries".
- dstack, code-reviewer.md:56-60: "Report every issue you find, including ones you are uncertain about ... Do not filter for importance or confidence at this stage".
- The skills also compete for the same request: ponytail-review lists "review this", "code review", "review my PR"; requesting-code-review lists "get this reviewed"; responding-to-review has trigger `code review` (:17).

**C3. Shortcut comments (partial conflict).**
- ponytail: "A shortcut with a known limit gets a code comment in this form: `shortcut: <the limit>, <when to upgrade>`."
- dstack, executing-plans:95-97: "if the surrounding code has none, the diff has none"; test-driven-development:220 bars an "unowned TODO". implementer-prompt.md:76-79 does allow "a deliberate deviation from the obvious implementation".
- A `shortcut:` comment has an upgrade trigger but no owner.

**C4. Unchecked work at the end (tension).**
- ponytail: "End your reply with one or two lines: what you skipped or did not check".
- dstack, verifying-before-done:43-47: "Run it, complete — not a subset"; "Claim only what the output supports". dstack also lets an honest non-claim stand (:49-50), so the two meet if the line lists only what could not be run.

**C5. Review rounds (conflict, only once 5.4.0 is installed).**
- task-to-pr: "up to 10 review rounds"; "must fix, should fix and nice to have all get fixed".
- dstack, subagent-driven-development:79-81: "Two review rounds on one task without approval ... do not loop a third time"; requesting-code-review:74 "Note Minor for later".

**C6. What a dispatched subagent sees (conflict of principle).**
- ponytail-subagent.js:6: "inject the same ruleset into each subagent".
- dstack, subagent-driven-development:27: "you construct exactly what they need".
- Effect (inference): implementers get C1 and C3, and reviewers get "Extra features are not [scope]" beside their brief.

**C7. Shared-code fix against task boundary (possible).**
- ponytail: "fix the root cause once in the shared code".
- dstack, implementer-prompt.md:67: "don't restructure things outside your task". debugging:127 agrees with ponytail. The clash appears only when the shared function is outside the task's files.

Agreements, stated twice when both are loaded: comment only the why (using-dstack:119-127); follow existing patterns (writing-plans:88-89); build nothing unrequested (implementer-prompt.md:117-120); fix at the source (debugging:127); fresh reviewer (requesting-code-review:23-26).

The map in this repo: the text injected into this session lists function names from skill scripts (`main`, `run`, `parse`) and `src/`, then "(2 more folders not listed)". It lists no skill, since it reads only source-code extensions.

## 5. Since the 2026-06-23 audit

From ponytail it took two optional Tier 3 items (debt ledger, benchmark methods) and fenced always-on hooks, the mode tracker, MCP and multi-host packaging. Neither Tier 3 item exists in dstack today. It did not assess the reuse ladder, the caller grep or the one-test rule.

## 6. Not verified

- The separate effect of any v5 rule or of the map: only the bundle is published.
- The rebuilt review and audit: no before/after data for the rebuild. #1634's bench (9 fixtures) is described in the PR; I did not look for it in the repo.
- The DeepSWE/Stet run behind items 2 and 3: cited in a code comment, source not opened. The outside benchmarks were not opened either.
- Whether Agent-tool subagents here receive the rules: read from the hook code, not observed. This teammate session did receive the SessionStart text and map.
- How often C1 to C7 change behavior: these are text comparisons, nothing was run.
