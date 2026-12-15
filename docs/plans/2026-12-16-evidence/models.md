# Claude 5.5 generation vs. the Opus 5 / Sonnet 5 / Fable 5.1 calibration: what changed for SKILL.md files

All sources retrieved 2026-12-16. Text in "double quotes" is verbatim. Lines marked **Inference** are mine. URLs are in the reference list at the end, keyed `[O55]` etc.

Release dates: Opus 5.5 on 2026-09-22 [A-O55]; Sonnet 5.5 on 2026-09-28 [A-S55]; Haiku 5.5 on 2026-10-07 [OV-H55]; Fable 5.2 on 2026-11-09 [OV-F52].

## 1. Behaviour changes per model

### Opus 5.5 (Claude Code default on Pro, Max, Ultra, Team, Enterprise and API [CC-MODEL])

| Topic | Documented behaviour | Source |
|---|---|---|
| Old prompts | "Existing Claude Opus 5 prompts should perform well without changes, and the patterns in" the Opus 5 guide "remain a reasonable starting point" | [O55] |
| Effort | Default `medium` (Opus 5: `high`). "Claude Opus 5.5 at `medium` matches or exceeds Claude Opus 5 at `high` on coding and knowledge-work evaluations". "Reserve `xhigh` and `max` for work where you've measured a quality gain" | [O55] |
| Thinking | Always on. To get less, lower effort; prompt text is less reliable. Prompts asking for reasoning in the response "might be declined" (`reasoning_extraction`) | [O55] |
| Early stop | "Treat a text-only end of turn as a report rather than as proof the task is done. Keep the task's parts in a checklist the model updates, such as a to-do tool or a file." It is "responsive to instructions that name the specific kinds of early stop you want it to avoid". The sample text is for fully unattended agents | [O55] |
| Under-exploration | "tends to get to work quickly, and on loosely specified tasks it helps to tell the model to look through the relevant sources before acting" (tested on multi-app automation, not coding) | [O55] |
| Verification | The 5.5 page has no verification section. A Dec 8 test on Opus 5.5: telling it to look an order up again after a refund or escalation "raised cost by ~23% per ticket on average" with no gain. Toy benchmark, Anthropic's own | [UNHOB] |
| Delegation | Page has no section. Same benchmark: mandatory delegation to a specialist raised cost ~55% versus offering it | [UNHOB] |
| Over-reach | "It also took overeager or destructive actions less than any other model we tested" | [SC-O55] |
| Reporting | Internal use (an "early and noisy analysis"): "the top subcategory of flagged behavior was asserting unverified inferences as established fact"; examples "include describing a partial check as a full read". A later blind read found it "dropped qualifiers no more often than previous models" | [SC-O55] |
| Verbosity, file length, literalism | Not addressed on the 5.5 page; only inherited by reference to the Opus 5 page | [O55] |

### Sonnet 5.5

| Topic | Documented behaviour | Source |
|---|---|---|
| Old prompts | "Existing Claude Sonnet 5 prompts should perform well without changes" | [S55] |
| Effort | Levels recalibrated: "a level doesn't produce the same amount of thinking as the same level on Claude Sonnet 5". API default `high`; start agentic coding at `medium` | [S55] |
| Verification | "generally checks its work before it reports a change as done. At `low` effort, though, it sometimes reports a change as done without running a check that exercises it." Recommended text: "run a real check that exercises the change before reporting it done […] A syntax-only check, or a check command that failed to start, does not count". Effect at `low`: "makes skipped or superficial checks rare, with no measurable change in task quality" | [S55] |
| Extra review | At `xhigh`/`max` "it can start its own rounds of review and verification, sometimes with subagents". Adding "Don't start extra rounds of review or hardening on your own, and don't launch reviewer subagents unless the user asked for a review" (at `max`) "cut session cost by about a third, with no change in quality" | [S55] |
| Asking vs acting | At `low` and `medium`, on long tasks, "it's more likely to stop and check in with the user before it completes its work" | [S55] |
| Over-building | "tends to add tests, documentation, and small supporting files that fit your repository's conventions, even when you don't ask for them. It does this at every effort level, and more at higher effort." | [S55] |
| Ideas vs building | Open-ended request: "can start building a presentation, report, or video when you only wanted ideas" | [S55] |
| Literalism | No section on the 5.5 page; the Sonnet 5 text ("does not silently generalize an instruction from one item to another") carries over by reference only | [S55], [S5] |

### Haiku 5.5

- Default `medium`. `high` "suits knowledge work, longer agent tasks, and strict instruction following" [H55].
- "At `low` and `medium` effort, Claude Haiku 5.5 sometimes reports a code change as done without running a check." Same fix as Sonnet 5.5 [H55].
- With long agent prompts at `low` it can stop early; `low` to `medium` "roughly halved early stopping. It also more than doubled the output tokens for each attempt" [H55].

### Fable 5.2

- Early stops, more often at `low`/`medium`. With the "finishing work" text, "about half as many sessions ended with unfinished work that could have been continued"; tokens rose about 30% [F52].
- "The model treats an instruction that contains "never" as absolute." Write "ask for approval before deleting files" if it should keep responsibility for the action [F52].
- Delegation depends on the prompt: "In an agentic coding product whose prompts invite delegation, it delegated readily." [F52]
- Goes quiet on long tool runs. "Every few tool calls, give the user a one-line update on where things stand." is a recommended line here [F52].

### Opus 5 / Sonnet 5 advice: changed, withdrawn or kept

| Old advice | Status on 5.5 | Source |
|---|---|---|
| Opus 5: remove "verify your work" instructions | **Sources differ.** Kept for Opus 5.5 by [UNHOB] (tested on it) and the bundled audit [AUDIT] ("re-test on your evals after removing"). The general guide still says self-check text "catches errors reliably" and names only Opus 5 as "the exception" [PBP]. **Reversed in part** for Sonnet 5.5 at `low` and Haiku 5.5 at `low`/`medium`: add one concrete check [S55], [H55] | as cited |
| Opus 5: low spawn counts, no subagents to verify | Not restated for 5.5. "Avoid mandatory delegation" is current [UNHOB]. Fable 5.2: review lines that tell it to delegate [F52] | as cited |
| Opus 5: limit written-file length | Not restated and not withdrawn. The bundled migration guide lists Opus 5 verbosity, over-verification and scope prompts as ones that "may no longer be needed - keep them as the starting point, then re-test each" [MIG-SKILL] | as cited |
| Sonnet 5: literal, does not generalise | Not withdrawn. The audit guide says current models follow instructions "more closely and more literally" [AUDIT] | as cited |
| CRITICAL / MUST / IMPORTANT | **Discouraged.** "piling on emphasis mostly makes Claude over-apply the rule" [CC-BP]. "Avoid boosters (IMPORTANT, MUST, CRITICAL)" [UNHOB]. Exceptions: the audit allows "calibrated urgency" in trigger text such as `description` [AUDIT]; the platform skill guide still suggests stronger language such as "MUST filter" if a rule is missed [SKILL-BP] | as cited |
| Keep going / do not be lazy | Advice differs by setting. Claude Code: such lines "are more likely to cause over-work than fix a stall" [CC-BP]. Unattended Opus 5.5 and Fable 5.2: name the specific stops to avoid [O55], [F52] | as cited |
| Carry effort settings over | **Withdrawn** for all 5.5 models; run a fresh sweep [O55], [S55] | as cited |

Contradiction on defaults: the API docs give `high` for Sonnet 5.5 and Fable 5.2 [EFFORT]; in Claude Code all four models default to `medium` [CC-MODEL]. Both are correct for their product.

## 2. Does Anthropic say to remove or re-test old scaffolding?

Yes, with "test" attached each time:

- Fable 5.2 [F52]: "some instructions and interventions designed for earlier models raised cost, caused side effects, or no longer had an effect." It names skills and agent files, and says to "delete cautions whose reason no longer holds, and rewrite absolute rules with their scope and reason".
- Opus 5.5 migration guide [MIG-O55]: "Instructions tuned for Claude Opus 5's behavior might no longer be needed".
- General guide [PBP]: "Treat a technique that names a model as measured on that model. Before you apply it to another model, test it against your own evaluations."
- Harness post, 2026-12-08 [UNHOB]: "Give Claude the goal, the reasons behind it, and completion criteria. Avoid prescribing steps unless their order or completeness matters. Remove outdated rules. For the rules you keep, say when they apply and why." On Anthropic's support-desk benchmark with planted faults, the audits cut cost by about 23% and accuracy rose around 0.8 points; "treat this as illustrative".
- Context post, 2026-07-24 [CTX5], on Opus 5 and Fable 5: "We removed over 80% of Claude Code's system prompt […] with no measurable loss on our coding evaluations." On skills: "Avoid making them overconstrained, except in highly important areas."
- Bundled audit guide [AUDIT]: "Skills and prompts written for prior models are often too prescriptive for current ones and degrade output quality". It also limits the cleanup: "an audit that finds nothing should change nothing". Its keep list includes exact scripts for fragile operations, prohibitions against failures that still reproduce, working redundancy, safety checks, and review gates a person set up on purpose.

Tool: `/doctor prompt-audit [path]` (v2.1.283+) audits skills and edits nothing until asked [CC-MEM].

## 3. Hard limits and recommendations for SKILL.md

| Item | Value | Source |
|---|---|---|
| `name` | Max 64 characters; lowercase, digits, hyphens; not "anthropic" or "claude" | [SKILL-BP] |
| `description`, open spec and API | Max 1,024 characters | [SPEC], [SKILL-BP] |
| `description` + `when_to_use`, Claude Code | Cut at 1,536 characters in the listing; configurable (`skillListingMaxDescChars`) | [CC-SKILLS] |
| Listing budget | 1% of the context window by default (`skillListingBudgetFraction`). Names always stay. On overflow Claude Code "drops descriptions starting with the skills you invoke least" | [CC-SKILLS], [CC-SET] |
| Body | Under 500 lines [SKILL-BP]; "< 5000 tokens recommended" [SPEC] | as cited |
| After compaction | The first 5,000 tokens of each invoked skill are re-attached, 25,000 tokens shared, most recent first; "older skills can be dropped entirely" | [CC-SKILLS] |
| Consequence | "put the most important instructions near the top of `SKILL.md`" | [CC-SKILLS] |
| References | One level deep; table of contents if over 100 lines | [SKILL-BP] |
| Frontmatter | Over 64 KB: skill does not load (v2.1.340) | [CC-LOG] |
| Subagent `skills:` preload | 32 skills at most (v2.1.295) | [CC-LOG] |
| Persistence | Not re-read on later turns: write "standing instructions rather than one-time steps" | [CC-SKILLS] |
| Cost | "every line is a recurring token cost. State what to do rather than narrating how or why" | [CC-SKILLS] |

- **Contradiction:** [CC-SKILLS] says not to narrate why; [UNHOB] and [F52] say to give rules their reason. **Inference:** one clause of reason per rule satisfies both; a paragraph of rationale does not.
- **Duplicate listings:** skills synced from claude.ai appear in terminal sessions as `anthropic-skills:<name>` (v2.1.275+) unless `syncClaudeAiSkills: false` [CC-LOG]. **Inference:** a catalog installed locally and uploaded to claude.ai is listed twice and uses the budget twice.
- `/skill-doctor` shows each skill's context cost and use [CC-SKILLS].

## 4. Claude Code features that could replace skill prose

Versions are from [CC-LOG]; features without a version were not dated here and may predate September.

| Prose in a workflow skill | Native feature | Note |
|---|---|---|
| Create one todo per task | **No longer available by default.** Task tools and `TodoWrite` are off for models after Opus 4.7, Sonnet 4.6 and Haiku 4.5 (v2.1.268, 2026-09-10). "On newer models, Claude keeps track of multi-step work without a written checklist" [CC-TOOLS]. Opt in with `CLAUDE_CODE_ENABLE_TODO_TOOLS=1`; background and cloud sessions keep them | Conflicts with the [O55] advice to keep a checklist in "a to-do tool or a file". **Inference:** a plan file satisfies both |
| Create or enter a worktree | `EnterWorktree` / `ExitWorktree`, `--worktree`, `isolation: worktree` for subagents [CC-WT] | Removal asks first if work may be unsaved (v2.1.327) |
| Review the diff | `/code-review`: runs in a fresh background subagent; follows `REVIEW.md` (v2.1.333); bugs only on most models (v2.1.328) [CC-CR]. `/simplify` for cleanups | Claude can start it itself unless restricted [CC-CR] |
| Prove the change works | `/verify`, `/run`, `/run-skill-generator` [CC-SKILLS] | Claude can't run the bundled `/verify` on its own [CC-SUB]. A personal or project skill named `verify` is run "right before each commit", except docs-only or tests-only changes (v2.1.286) [CC-SKILLS] |
| Keep going until done | `/goal`: a separate model checks the condition after every turn [CC-GOAL]; `Stop` hook for a hard check | |
| Open a PR, work on feedback | `/ship`, `/steward`; the user merges [CC-SHIP]. The skill text in Claude Code 2.1.347 says only a line the user types starts them | |
| Plan before coding | `/plan`. Claude now "suggests plan mode only when the right approach is unclear" (v2.1.345) and asks more questions first (v2.1.347) | |
| Fan-out choreography | Dynamic workflows [CC-WF]; `/batch` for mass edits, each unit in its own worktree | |
| Rules that must always hold | Hooks and deny rules. "If it's a rule that can't bend, turn it into a hook or a deny rule" [CC-BP] | Skill hooks can no longer approve calls in auto mode (v2.1.345) |

Anthropic's own weighting of skill types [HOWSKILLS] (June 2026, before 5.5): "Verification skills have had the most measurable impact on Claude's output quality internally", meaning skills that drive the real product. Also: "The highest-signal content in any skill is the Gotchas section".

## 5. Independent evidence

**No study found measures skill benefit or harm on Opus 5.5, Opus 5 or Fable.** The newest Claude models covered are in the Model column.

| Study | Result | Claude models | Weight |
|---|---|---|---|
| SkillsBench [SB], NeurIPS 2026 poster | Curated skills 33.9% → 50.5% pass rate (+16.6 pp). Software engineering +11.6 pp, among the lowest domains. 13 of 87 tasks got worse. Compact +19.0 and standard +21.5 pp vs comprehensive +0.7 pp (5 tasks). One to three skills beat four or more. Self-generated skills: −8.1 pp in Claude Code | Opus 4.8, 4.7; Sonnet 4.6. Lift on Opus 4.8: +8.4 pp | Strongest. "Comprehensive" bucket is small |
| WebDev-Skills-Bench [WDS], preprint, Aug 2026 | Public web skills lowered Pass@2 by 1.3–4.2 pp and raised token cost 72–394%. On Sonnet, an irrelevant skill of equal length caused most of the loss. Anti-pattern rules were the only part with a reliable benefit | Sonnet 4 | Old model; whole skill injected into every prompt, unlike on-demand loading |
| AGENTS.md study [AGM], v3 Sep 2026 | Context files do "not generally improve task success rates, while increasing inference cost by over 20% on average". Repository overviews did not help; instructions were followed | Sonnet 4.5 | The earlier workshop version said files tend to reduce success; v3 says no general improvement |
| Skill revisions [EVO], preprint, Oct 2026 | An added rule raised the required action by +0.23 and final correctness by +0.10. Gain "comes mainly from rules that name a command or path". On-demand loading kept about half of it | Sonnet 4.5 | Sonnet 4.5 outcome result underpowered |
| Rules replay [LES], Oct 2026 | Five past agent failures replayed: four tasks finished, three failures did not recur with or without the fix. The one that recurred (stale counts) was stopped by a lint check, not prose | **Sonnet 5.5** | One author, one repository, three runs per cell: exploratory |
| Adherence factors [ADH], May 2026 | File size, position, architecture and contradictions made no detectable difference to compliance; compliance fell with each further function generated | Sonnet 4.6, Opus 4.6 | Trivial target rule. **Contradicts** Anthropic's "Longer files […] reduce adherence" [CC-MEM] |
| Skill Roulette [ROU] | Accepted registered report on invocation rates with Sonnet 5.5. **No results yet** | Sonnet 5.5 | Worth watching for description wording |

**Inference:** the evidence favours short skills that carry local commands, gotchas, limits of use and a light fallback, and disfavours general teaching and heavy pipelines. SkillsBench names the same harm pattern: a heavyweight pipeline displacing a better native strategy [SB]. Whether the size of the effect holds on 5.5 is unmeasured.

## ADR-0030/0031 premise → still true on 5.5? → source

| # | Premise | Still true on 5.5? | Source |
|---|---|---|---|
| 1 | 0031 §1: targets are Opus 5, then Sonnet 5, with Fable 5.1 as guard | **No.** Current models are Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.2; Opus 5.5 is the Claude Code default. No Haiku target exists in the ADR | [CC-MODEL] |
| 2 | Opus 5 "verifies, self-corrects and delegates without being told and over-applies any instruction to do more of it" | **Holds for verification rituals and forced delegation** on one toy benchmark (+23%, +55% cost). The Opus 5.5 page itself is silent | [UNHOB], [O55] |
| 3 | Opus 5 "writes longer files than the task needs" | **Unknown on Opus 5.5.** Listed as re-test, neither repeated nor withdrawn | [MIG-SKILL] |
| 4 | Sonnet 5 is literal and does not generalise past a list | **Carried over by reference only**; no 5.5-specific statement | [S55], [S5] |
| 5 | Sonnet 5 at low effort: "the fix is effort, not prose" | **No, for verification.** On Sonnet 5.5 at `low`, one paragraph of prose fixed skipped checks at little cost. Still true for thinking depth | [S55] |
| 6 | Fable 5.1 under-narrates; never suppress updates | **Yes, and wider**: remove update suppressors for Fable 5.2, Opus 5.5 and Sonnet 5.5 | [AUDIT], [F52] |
| 7 | Rule 5: state the length of written files | **Harmless, unproven on 5.5.** The audit favours audience or outcome wording over word counts; the rule's wording already does that | [AUDIT] |
| 8 | Rule 6: dispatch floor, ceiling, one message | **Yes.** "Tell Claude when sub-agent delegation is worthwhile. Avoid mandatory delegation." | [UNHOB] |
| 9 | Rule 7: verification stated once, no re-check | **Yes for Opus 5.5. Incomplete for Sonnet 5.5 (`low`) and Haiku 5.5 (`low`/`medium`)**: the one statement should name a real check and what does not count | [UNHOB], [S55], [H55] |
| 10 | Rule 7's exemption for independent reviewers at named checkpoints | **Yes.** Final check against clear criteria, human-set gates and fresh reviewers are endorsed; a reviewer on every step is not (+89% cost) | [UNHOB], [AUDIT], [CC-BP] |
| 11 | 0031 §4: ablate on Opus 5 at daily effort | **No.** Results and effort levels do not transfer; `medium` on 5.5 is the comparable start | [PBP], [O55] |
| 12 | 0031 §5: ablation before removing a rail | **Yes** | [MIG-SKILL], [UNHOB] |
| 13 | 0031 §6: write positively; add counter-excuses only after measured failure | **Yes.** Nuance: specific anti-pattern rules were the useful part in one study, and named patterns work for frontend style | [AUDIT], [WDS], [O55] |
| 14 | YAGNI: the pages "disagree on emphasis, not on content" | **Weakened (Inference).** They now differ on content: add a check (Sonnet, Haiku) vs remove rituals (Opus); finish-the-work text (Fable, unattended Opus) vs stop-adding text (Sonnet). One body can still serve all if the check is concrete and stated once | [S55], [H55], [F52] |
| 15 | 0030 §1: a closed list is a ceiling, so every list declares itself | **Plausible, not confirmed on 5.5.** Rests on #4. No source tests the marker | [S5], [AUDIT] |
| 16 | 0030 §2: exit criteria, not step sequences | **Yes, strengthened** | [UNHOB], [AUDIT] |
| 17 | 0030 §3: do not restate what the model knows | **Yes.** The ADR's mechanism (it "replaces" the model's version) is its own claim; no source found for it | [SKILL-BP], [HOWSKILLS] |
| 18 | 0030 §5: re-justify `deterministic-dominant` skills once per major release | **Yes, and now due** if 5.5 counts as a major release | [F52], [PBP] |

Not covered by either ADR: early stopping and checking in (Opus 5.5, Sonnet 5.5, Fable 5.2, Haiku 5.5), task tools missing by default, instructions that ask for visible reasoning being declined, and "never" read as absolute on Fable 5.2.

## Not verified

- The `claude-platform_docs` tools were not available; platform docs were read as `.md` pages from the same site.
- [AUDIT] and [MIG-SKILL] are files bundled with Claude Code 2.1.347, not public pages. The public Opus 5.5 guide has only the shorter sentence quoted in section 2.
- System cards were searched by keyword, not read in full. The changelog was filtered by keyword for September to December 2026; small entries may be missing.
- No Anthropic statement was found on whether Opus 5.5 still writes over-long files or over-delegates unprompted.
- No source gives a measured best skill length, or tests open/closed list markers.
- The studies' data and code were not checked; numbers come from the papers.

## References

- [O55]: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5
- [S55]: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5
- [H55]: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5
- [F52]: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2
- [S5]: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5
- [PBP]: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices
- [EFFORT]: https://platform.claude.com/docs/en/build-with-claude/effort
- [MIG-O55]: https://platform.claude.com/docs/en/models/opus-5-5/migration-guide
- [OV-F52]: https://platform.claude.com/docs/en/models/fable-5-2/overview
- [OV-H55]: https://platform.claude.com/docs/en/models/haiku-5-5/overview
- [SKILL-BP]: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices
- [SPEC]: https://agentskills.io/specification
- [A-O55]: https://www.anthropic.com/claude-opus-5-5
- [A-S55]: https://www.anthropic.com/claude-sonnet-5-5
- [SC-O55]: https://www.anthropic.com/claude-opus-5-5-system-card
- [UNHOB]: https://claude.dev/blog/unhobbling-agent-harnesses/
- [CTX5]: https://claude.dev/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models/
- [HOWSKILLS]: https://claude.dev/blog/lessons-from-building-claude-code-how-we-use-skills/
- [CC-SKILLS]: https://code.claude.com/docs/en/skills
- [CC-SET]: https://code.claude.com/docs/en/settings-reference
- [CC-BP]: https://code.claude.com/docs/en/best-practices
- [CC-MEM]: https://code.claude.com/docs/en/memory
- [CC-MODEL]: https://code.claude.com/docs/en/model-config
- [CC-TOOLS]: https://code.claude.com/docs/en/tools-reference
- [CC-SUB]: https://code.claude.com/docs/en/sub-agents
- [CC-WT]: https://code.claude.com/docs/en/worktrees
- [CC-CR]: https://code.claude.com/docs/en/code-review-local
- [CC-GOAL]: https://code.claude.com/docs/en/goal
- [CC-SHIP]: https://code.claude.com/docs/en/ship-command
- [CC-WF]: https://code.claude.com/docs/en/workflows
- [CC-LOG]: https://code.claude.com/docs/en/changelog
- [AUDIT]: bundled file `claude-api/shared/prompt-audit.md`, Claude Code 2.1.347
- [MIG-SKILL]: bundled file `claude-api/shared/model-migration.md`, Claude Code 2.1.347
- [SB]: https://arxiv.org/abs/2602.12670
- [WDS]: https://arxiv.org/abs/2608.23067
- [AGM]: https://arxiv.org/abs/2602.11988
- [EVO]: https://arxiv.org/abs/2610.04832
- [LES]: https://arxiv.org/abs/2610.32578
- [ADH]: https://arxiv.org/abs/2605.10039
- [ROU]: https://arxiv.org/abs/2611.23266
