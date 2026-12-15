# Audit: dstack planning chain (12 skills)

dstack at `740f83d`, read 2026-12-16. Rubric: the audit rubric. Paths are relative to `dstack/skills/`. No repo was edited and no agent session was run. Severity follows the rubric; severity and the proposed edits are my suggestions.
"Reproduced" = run in a throwaway repo (git 2.43.0) or computed. Report 1 = `superpowers-workflow.md`.

## 1. Skills nobody had audited in this round

### discovering-requirements: small fix

| id | Sev | Where | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| DR1 (R10) | P2 | `discovering-requirements/references/discovery-doc.md:12-15`: Light "omits §2b, §3b, §4, §5, and §6" | §6 is the only section with `FR`/`NFR` tables. Light still needs them: Stage 6 states each `FR`'s contribution, and `/writing-specs` stops without requirement IDs | Verified. All 4 Light documents in `docs/discovery/` omit §6 and put their `FR` rows in §7 instead, so practice already works around it | Say: "Light writes `FR`/`NFR` rows in §7 and omits only the `BR`/`SR` levels" |
| DR2 (R10) | P2 | `references/constraint-sourcing.md:101-104`: §5 Status is the "**one field** that may be amended in place on an `AGREED` document" | Against `discovery-doc.md:210-213` (amending requirements in place is "the normal path, including on an `AGREED` document") and `SKILL.md:249` | Verified | Change to "may be amended in place, like any other amendment, through the change log" |
| DR3 (R10) | P2 | `SKILL.md:234`: label choice "is decided in `/prioritizing-work`"; `:308`: that skill owns ordering "across documents, not inside one requirement set" | Nobody owns `MUST` inside one set. `/prioritizing-work` also refuses below 5 items and needs outside effort estimates. A usable rule exists at `discovery-doc.md:185` | Verified | `:234`: "a row is `MUST` when the first cut is not shippable without it; `/prioritizing-work` ranks across documents" |
| DR4 (R8) | P2 | `SKILL.md:15` allows `WebSearch WebFetch Bash Write`; `:72` reads tickets, prior documents and sources | No line says fetched text is data, not instructions | Verified; no incident known | One sentence in Posture 1 |
| DR5 (R9) | P2 | `SKILL.md:13`, `:37`: trigger "acceptance criteria" | This skill writes none. `/writing-specs` Stage 6 does, and its description lacks the phrase | Verified | Move the trigger to `/writing-specs` |
| DR6 (R10) | P2 | `references/worked-example.md:34-45` goes from Stage 3 to Stage 5 | The example has an Applicant, so the blocking Stage 4 privacy gate should fire or be ruled out. `SKILL.md:290` calls it the full example | Verified; copying risk inferred | Add a two-line Stage 4 |
| DR7 (R3) | P2 | `SKILL.md:311`: "Send the document through `/multi-persona-review`", no size condition | See chain finding C6 | Verified | Add "when being wrong is expensive" |
| DR8 (R11) | P3 | `discovery-doc.md:193-198` and `requirement-quality.md:74-76` | Same modal-verb rule twice; plain duplicate | Verified | Keep one |

**Keep:** the ban on the agent writing `VERIFIED`, never-block carve-outs, Stage 2.5, evidence statuses, "recommend, do not interrogate", Judgment. No finding for R1, R2, R4, R5.

### prioritizing-work: small fix, plus repair both worked examples

| id | Sev | Where | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| PW1 (R1) | P1 | `SKILL.md:85` declares capacity; no rule uses it. `Must%` is `M / P` (`:184`) | A round can PASS with Musts the team cannot deliver. Musts of 60 pd, pool 110 pd, capacity 40 pd gives 54.5% = PASS. The worked round (`references/scoring-project.md:173-195`) orders 48 pd into 40 pd and does not say what falls out | Computed; every `capacity` mention checked | Stage 5: "`M > capacity` is FAIL whatever `Must%` says; mark where the order passes capacity" |
| PW2 (R10) | P2 | `references/priority-doc.md:91`: "E is scheduled before D ... E is the falsifier for assumption #1 (R1)" | With 5 items R1 requires position 1 (`SKILL.md:119`); here it is 4th, which S9 rejects. `scoring-project.md:195` orders D before E and never applies R1 | Computed | Put the falsifier first in both examples |
| PW3 (R10) | P2 | `scoring-project.md:179-183` | Must item C has no F1 evidence, though `:24` needs both filters. B, D and E have no Should/Could number, though `:54` calls that "a defect" | Verified | Fill the missing cells |
| PW4 (R10) | P2 | `SKILL.md:133`: E3 permits "Categories, bands and **order** only"; `references/evidence-rules.md:56-60` caps S/M/L effort at E3 | Unclear whether the PROJECT ratio `R` may be printed at E3. This is the usual case, since an LLM's estimate is inadmissible (`:17`) | Verified | State whether `R` is allowed at E3 |
| PW5 (R11) | P3 | `scoring-project.md:99-102`: each letter needs ≥5 items, else `DEGRADED` | Needs 15 or more items, while the skill starts at 5, so the label is nearly constant | Computed | Keep only the 25% single-item test |
| PW6 | P3 | `scoring-product.md:228` prints a RICE score for a `P0_GATE` row that `:168` says is "not scored"; `evidence-rules.md:42` "`done` tier", a tier that does not exist | Small contradictions | Verified | Drop the score; write "any tier claim" |

Checked and correct: the Kano table, the 56.3 / 33.3 / 60.4 / 65.1 arithmetic, the Confidence percentages.
**Keep:** R2-R6, the evidence tiers, "never medium", the tie band, the forbidden cure, Stage 6 order, Refusals.

### writing-specs: small fix

| id | Sev | Where | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| WS1 (R10) | P1 | `writing-specs/references/spec-doc.md:319-323`: sign-off is needed for §7, §10, decisions, contract shapes and schema; "anything else: a change-log row only" | §8 acceptance criteria fall under "anything else". An executor can weaken a criterion on an `AGREED` spec without sign-off. `executing-plans/SKILL.md:110-114` and `finishing-development-branch/SKILL.md:71-76` both expect a sign-off there, and `running-uat/SKILL.md:82-83` says escalate | Verified; no incident known | Add "§8 acceptance criteria" to the business-owner row |
| WS2 (R10) | P2 | `spec-doc.md:20`: Light writes §0-§3 and §8-§11 | §12 Change log is missing for Light and has no stage in `:28-36`. The amend rule, `/executing-plans` and `/finishing-development-branch` all need it. `:25` also says "twelve sections"; there are 13 | Verified. The one Light spec in `docs/specs/` added §12 anyway | Add §12 to Light and to Stage 7 |
| WS3 (R10) | P2 | `spec-doc.md:75-76`: draft requirement IDs: "expect renumbering" | `discovery-doc.md:202`: "Never renumber" | Verified | "IDs may be added or dropped, never renumbered" |
| WS4 (R3) | P2 | `SKILL.md:293`: "Send the finished spec through `/multi-persona-review`", at every depth | See C6 | Verified | Add a condition |

**Keep:** two audiences, Stage 1 evidence rule, gate semantics, reversibility column, the good/bad decision. No finding for R1, R2, R4, R5.

### designing-test-cases: small fix

| id | Sev | Where | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| TC1 (R10) | P1 | `designing-test-cases/SKILL.md:222`: "the `human` rows ... are what `/running-uat` needs" | See C1 | Verified, and counted in two real sets | See C1 |
| TC2 (R10) | P2 | `SKILL.md:87`: Light skips Partition and Rank | Stage 3 applies "the technique the shape selected" (`:145`), and shape is chosen in Partition. Stage 7 and the report need a ranked list and a blocker count (`:218`, `:238-240`), which Rank produces. `references/case-set.md:11` also drops §4b, which holds Status and Depends on | Verified | Light: "name the shape inline, mark release effect, skip the rest of Stages 2 and 5" |
| TC3 (R10) | P2 | `SKILL.md:87-88`: Light keeps the set "inline" | `/writing-plans` cites `TC-n` (`writing-plans/SKILL.md:287-288`) and prefers a fresh session, where inline IDs do not exist | Verified | "Inline, or in the plan file when a plan will cite it" |
| TC4 (R10) | P2 | `SKILL.md:173-176`: one verdict may need several postconditions | `case-set.md:109` bans conjunctions in Given/Then for human rows; so does `running-uat/references/uat-report.md:24`, whose own sample uses "and" (`:10`) | Verified | Allow several postconditions of one verdict in all three |

R6: the 14% vs 25% figure (`SKILL.md:54`) matches the abstract of arXiv 2607.05139, read 2026-12-16.
**Keep:** the reading rule, freeze-before-code reason, falsification target, authority matrix, "criteria with ≥1 case". No finding for R1, R2, R4, R5.

### using-dstack: small fix

| id | Sev | Where | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| UD1 (R2) | P2 | `using-dstack/SKILL.md:55`: "A skill with a checklist gets one todo per item" | Task tools are off by default on current models (`models.md` section 4) | Sourced | Delete the sentence |
| UD2 (R10) | P2 | `:6-7` "If there is a real chance a skill applies, invoke it"; `:31` "invoke on a match, not on doubt" | Open since the September plan; the description is what loads in every session | Verified | Align the description with `:31` |
| UD3 (R2) | P2 | `:47-49`: "Never `Read` a skill file ... there is one host and one way in" | ADR-0029 supports Codex reading the source. Codex is the larger user of this skill: 65 sessions against 14 in Claude Code (the plan header section D) | Sourced | "In Claude Code use the `Skill` tool; elsewhere read the file" |
| UD4 (R10) | P2 | `:106-109`: "work through the whole list" runs `/prioritizing-work` at 5 or more items | No exemption for a plan that is already ordered. `executing-plans/eval/cases.jsonl:2` ("eksekusi semua 8 task") must simply run | Verified; misfire inferred | Add "unless the list is already an ordered plan" |
| UD5 (R10) | P2 | Feature chain `:130-139` vs `references/skill-catalog.md:78-84` | The router omits `/requesting-code-review` and worktrees; the catalog omits `/prioritizing-work`. Review before merging to main is mandatory in `requesting-code-review` | Verified | Keep one chain in the router; delete the catalog copy (plain duplicate) |
| UD6 (R10) | P2 | `:79-81` and the chain offer only two ways to run a plan | `writing-plans/SKILL.md:300-301`: "a small one is executed directly" | Verified | Add "small plan: run it directly" |

**Keep:** router table and its openness marker, the three cross-cutting paragraphs, instruction priority, match on intent.

## 2. The seven already compared with superpowers

Severities for report 1 findings: **P0** finishing Step 6 recompute; worktrees zsh `path`. **P1** worktrees ignore check, native base commit; finishing never-committed files; main-branch sentence (executing-plans, subagent-driven-development); executing-plans spec not read, no final review; subagent prompts' missing no-dispatch rule; writing-plans saved plan not reviewed, Review Focus. **P2** all others. The plan-size item stays an open question, not a defect.

New findings only:

| id | Sev | Where | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| EP1 (R1) | P1 | `executing-plans/SKILL.md:62`: "Check out the branch it names" | See C2 | Reproduced | See C2 |
| WP1 (R10) | P2 | `writing-plans/references/plan-review-pass.md:23` "what you owe every plan", `:69` "must return a finding" | `SKILL.md:293-295` makes the walk optional since 0.11.0. Eval cases 4 and 8 still require it | Verified | Align the reference and the two cases |
| WP2 (R10) | P2 | `writing-plans/SKILL.md:91-93`: task order "is your design call" | See C3 | Verified | See C3 |
| SD1 (R10) | P2 | `subagent-driven-development/SKILL.md:46`: the table sends any independent plan here | The description (`:5`) requires a plan too large for one context; the table has no size column | Verified | Add the size condition |
| SD2 (R2) | P2 | `SKILL.md:65`, `:82`, `:116`; `references/example-workflow.md:11`: one todo per task | Same as UD1; the plan's Status block already records state | Sourced | Use the Status rows |
| SD3 (R10) | P3 | `references/code-quality-reviewer-prompt.md:14` passes "Task N from [plan-file]" | `SKILL.md:157` says never make a subagent read the plan | Verified | Paste the task text |
| BR1 (R10) | P2 | `brainstorm/SKILL.md:214`: after alignment, `/test-driven-development` | Skips spec and plan; the catalog says `/writing-plans` (`skill-catalog.md:16`) | Verified | Point to `/writing-specs` or `/writing-plans` |
| BR2 (R10) | P2 | `brainstorm/eval/cases.jsonl:2` penalises "Giving an opinion immediately" | `SKILL.md:103-113` shows exactly that as the correct answer to the same prompt | Verified | Fix the case |
| DP1 (R10) | P2 | `dispatching-parallel-agents/SKILL.md:134` offers "Fix tests only" as a good constraint | `executing-plans/SKILL.md:129` forbids editing a test to pass; this skill's own sample (`:117`) fixes production code | Verified; effect inferred | Replace with "stay inside these files" |

`using-git-worktrees` and `finishing-development-branch`: no new finding beyond the chain section.

## 3. The chain end to end

### Broken or missing handoffs

| id | Sev | From -> to | Expected | Produced | Minimal edit |
|---|---|---|---|---|---|
| C1 | **P1** | designing-test-cases -> running-uat | `running-uat/SKILL.md:74-76`: the enumerated acceptance criteria; "its `human`-level rows are this list" | `human` means only a person can judge it (`spec-doc.md:253-254`). Criteria tested at `e2e` or `integration` never reach browser acceptance. In the two real sets, human rows cite **3 of 11** and **3 of 12** criteria. Also, `running-uat` says this skill produces criteria, while that skill stops without them (`designing-test-cases/SKILL.md:72`) | `running-uat:75` and `designing-test-cases:222`: the UAT list is every user-visible `AC-n` from the spec, plus the `human` rows |
| C2 | **P1** | writing-plans -> executing-plans | An existing branch and a readable plan file | Nothing creates the branch or commits the plan. Reproduced: new branch, `pathspec 'feat/x' did not match`, rc 1; branch held by a worktree, `already used by worktree`, rc 128; uncommitted plan, absent from a new worktree | `writing-plans`: commit the plan. `executing-plans:62`: "check it out; create it if no task has started; if a worktree holds it, work there" |
| C3 | P2 | writing-specs -> writing-plans | `writing-specs/SKILL.md:294-295`: the plan carries "the build order, not re-deriving it" | `writing-plans` never mentions `CMP-n`, `Blocked by` or the first buildable slice, and calls ordering its own decision (`:91-93`) | `writing-plans:91`: "start from the spec's `Blocked by` column" |
| C4 | P2 | discovering-requirements -> writing-specs | `spec-doc.md:53-56` cites `discovery E-3` and `discovery OUT-2` | The discovery template has no ID column in §9 and never defines `E-n` or `OUT-n`. All 4 real Light documents added `OUT-n` on their own | Add both prefixes to `discovery-doc.md` §7 and §9 |
| C5 | P2 | running-uat -> finishing-development-branch, designing-test-cases | Run log "or artifact paths" (`finishing:56-58`); a run record in `docs/tests/` (`case-set.md:154-159`) | `running-uat` names no location and never mentions the run record, so a later session cannot find the evidence | Name one path in `running-uat` |
| C6 | P2 | discovering-requirements, writing-specs -> multi-persona-review | Both send their document there unconditionally | Neither chain listing includes it. One review is "roughly ten to thirteen dispatches" (`multi-persona-review/SKILL.md:69`), so two documents cost about 20-26. That skill's own floor (under about one screen) exempts only very short ones | Make both conditional, as `writing-plans:294-295` does |
| C7 | P2 | prioritizing-work -> writing-specs, writing-plans | Plans carry "MUST/P0_GATE" | No later skill names `docs/priority/`. The document prints `Must`, not `MUST` | `writing-plans:49`: name the path |
| C8 | P2 | prioritizing-work placed before writing-specs | Effort from an implementer, a spike or a sized design (`evidence-rules.md:17`) | None exists yet at that point, so effort is normally S/M/L (E3). Inference | Say so in Stage 3 |

Clean: `AC-n` / `FR-n` / `TC-n` in `Covers:`, `Implements:` with status, deviations to the amend rule, the assignment table, risk tier names, the Status block vocabulary.

### Same rule, different wording

| Rule | Versions |
|---|---|
| Asking the user | `discovering-requirements/SKILL.md:79-80` "at most one round"; one-at-a-time "gets refused, and rightly". `brainstorm/SKILL.md:81` "One question per turn". The router runs both "alongside" each other (`using-dstack/SKILL.md:130-131`). P2: say which protocol wins |
| Review cadence | `requesting-code-review/SKILL.md` "Mandatory: After each task in a multi-task plan"; its description and `writing-plans:150` say at checkpoints; `executing-plans` says nothing. P2 |
| Comment discipline | Near-identical paragraphs in `using-dstack:119-127` and `executing-plans:95-103`; other forms in finishing, test-driven-development and the subagent prompts. The subagent copy is needed; the `executing-plans` one is a plain duplicate when the router is loaded. P3 |
| Main-branch consent | `executing-plans:139`, `subagent-driven-development:155` (report 1) |
| Sign-off for criterion changes | WS1 |

### Tokens one feature loads

Method: dstack's own estimator (characters / 4, plus 5%), frontmatter excluded. It is approximate and was not checked against a current tokenizer.

| Part | Bodies | References if all are read |
|---|---:|---:|
| using-dstack | 2,575 | 5,657 |
| discovering-requirements | 3,810 | 6,490 |
| prioritizing-work | 3,955 | 8,856 (5,612 PROJECT lane only) |
| writing-specs | 3,843 | 4,846 |
| designing-test-cases | 3,580 | 5,677 |
| writing-plans | 3,299 | 1,398 |
| **Planning subtotal** | **21,062** | **32,924** |
| Execution, inline: worktrees, executing-plans, TDD, UAT, verifying, finishing | 12,500 | 3,810 |
| Execution, subagents: the same with subagent-driven-development | 13,369 | 6,873 |
| requesting-code-review | 769 | 1,184 |
| **Whole chain, inline** | **34,331** | 37,918, total **72,249** |
| **Whole chain, subagents** | **35,200** | 40,981, total **76,181** |

- Not counted: documents produced, source code, subagent contexts, skill listings, and multi-persona-review (3,948 body, 23,600 references).
- **R4:** each of the 12 bodies is under 5,000 tokens by this estimate, so none is cut after compaction. But all skills share 25,000 tokens, most recent first (`models.md` section 3). Inference: compaction late in a one-session subagent run keeps the skills from finishing back to writing-specs (about 24,860) and drops prioritizing-work, discovering-requirements and the router. A fresh session after planning avoids this, as `writing-plans:303-305` already advises.

## 4. Verdicts

| Skill | Verdict |
|---|---|
| discovering-requirements | Small fix: Light section map, amend wording |
| prioritizing-work | Small fix: capacity rule, worked examples |
| writing-specs | Small fix: sign-off for criteria, change log in Light |
| designing-test-cases | Small fix: UAT handoff, Light path |
| using-dstack | Small fix: todo line, description, one chain |
| brainstorm | Small fix: next step and one eval case. Keep recommendation-first |
| writing-plans | Small fix: commit the plan, carry build order. Keep visible slice, Status block, code rail (its ablation says so) |
| executing-plans | Small fix: rewrite Step 1.2, plus report 1 items. Keep "trust the block" |
| subagent-driven-development | Small fix: size condition, no todos, prompt rules. Keep fresh context, sequential tasks, four statuses |
| dispatching-parallel-agents | Small fix: one constraint example. Keep decision table and floor |
| using-git-worktrees | Rewrite the Step 1b snippets and ignore check. Keep detection and native-first |
| finishing-development-branch | Rewrite Step 6. Keep typed discard and merge, remove, delete order |

## Not verified

- No agent run tested any finding, so how often a model hits these gaps is unknown. C1 rests on two case sets, both about dstack skills rather than an application.
- `diagrams.md:129-132` calls Mermaid's C4 types experimental. Needs live check: the page I tried returned 404.
- The `deterministic-dominant` band of three of these skills still lacks its ablation. That is an existing owner decision, so I raised no finding.
- Codex session counts and model facts come from reports 04 and 05; I did not recount them.
