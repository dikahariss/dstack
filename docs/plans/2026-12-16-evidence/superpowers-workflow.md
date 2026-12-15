# superpowers v6.1.1 -> v7.1.0: planning/execution skills, compared with dstack

Range `d884ae0..v7.1.0` (7.1.0 = 2026-12-11). dstack read at `740f83d`. `sp` = superpowers.

**How to read this**
- Evidence: **measured** (numbers, model, harness) / **reported** (a user's bug report) / **mechanical** (deterministic git or shell behaviour) / **opinion** (reason stated, no data).
- "Reproduced" = I ran the dstack snippet in a throwaway repo (git 2.43.0, `zsh -f` or bash). No agent sessions were run.
- Releases are squash commits: `b36e082` 6.3.0, `5bf4e78` 6.4.1, `8ca22db` 6.4.2, `bb92a77` 7.0.0, `2ce8aa1` 7.0.1, `22f0b46` 7.0.2, `522986d` 7.1.0. The PR number is the useful reference. 6.2.0 changes have their own commits.
- PR/issue bodies were read from GitHub with `gh` on 2026-12-16. They are the authors' own claims.
- dstack paths are relative to `dstack/skills/`. Lines starting "Inference:" are mine.

## Sizes (words, `wc -w`)

| Skill | sp 6.1.1 SKILL.md | sp 7.1.0 SKILL.md | sp other files 7.1.0 | dstack SKILL.md |
|---|---|---|---|---|
| brainstorming / brainstorm | 1553 | 3143 | builder-check 143, visual-companion 1879, server scripts | 1281 |
| writing-plans | 1068 (+235 reviewer prompt) | 1637 | none | 2217 (+912 review pass) |
| executing-plans | 377 | 3256 | task-start 209, task-done 345 | 1061 |
| subagent-driven-development | 3083 | 2928 | references 2027, prompts 3063, scripts 3880 | 1474 (+1763 references) |
| using-git-worktrees | 1154 | 1330 | none | 1422 |
| finishing | 1042 | 1854 | none | 1592 |
| dispatching-parallel-agents | 950 | 865 | none | 1051 |

sp caps each SKILL.md at 20,000 bytes. The dstack seven are 6,356 to 13,316 bytes, so all are under it.

## 1. using-git-worktrees

| Change | Version, PR | Stated reason | Evidence | dstack status |
|---|---|---|---|---|
| Snippet variable `path` renamed `worktree_path` | 7.1.0, #2736 | zsh ties `path` to `PATH`; `git worktree add` fails "command not found: git", as does every later command in that shell | mechanical; sp added a zsh test | **Has defect. Reproduced.** `using-git-worktrees/SKILL.md:134` `# For project-local: path="$LOCATION/$BRANCH_NAME"`, `:137` `git worktree add "$path" -b "$BRANCH_NAME"`, `:138` `cd "$path"`. With the assignment: `command not found: git`, rc 127, twice. The assignment is only in comments; run verbatim without it, zsh expands `"$path"` to the PATH directories joined by spaces. This machine's shell is zsh |
| Ignore check covers only the chosen directory, with a trailing slash | 7.1.0, #2515, #2736 | Check passed if either directory was ignored | mechanical + reported | **Has defect. Reproduced both ways.** `:119` `git check-ignore -q .worktrees 2>/dev/null \|\| git check-ignore -q worktrees 2>/dev/null`. (a) Both dirs exist, only `worktrees/` ignored: dstack rc 0 (passes), sp rc 1. (b) `.worktrees/` in .gitignore, dir not created yet: dstack rc 1 (false "not ignored", so a needless .gitignore commit), sp rc 0 |
| Record START_HEAD; after a native tool creates the worktree, compare and fast-forward, or stop if diverged | 7.1.0, #2245, #2736 | Native tools may branch from the remote default, leaving unpushed commits (the plan) behind | reported: 4 harness worktrees on `origin/main`, 3 commits behind local main | **Has the gap.** `:82` `If you do, use it and skip to Step 2.` No base check. The `EnterWorktree` description in this session says `fresh` (default) branches from `origin/<default-branch>`; `head` uses local HEAD. I found no `baseRef` setting in the Claude settings files I searched |
| `WorktreeCreate` removed from tool-name examples | 7.1.0, #2736 | It is a settings hook, not a tool | fact | **Has it.** `:82` lists `WorktreeCreate` |
| "Work in the new worktree" (some tools only return a path) | 7.1.0 | Codex `create_worktree` leaves the session in the old checkout | fact about a harness | Absent. Not needed for `EnterWorktree`, which switches the session |
| Removed "GIT_DIR != GIT_COMMON is also true inside submodules" | 7.1.0, #2736 | False: both resolve to the same directory | mechanical (sp on git 2.54) | **Has the false sentence. Reproduced** on 2.43.0: both print `.git/modules/s`. `:55`. The guard is harmless; only the sentence is wrong |
| `poetry install` only for Poetry projects | 7.1.0, #1108 | Fails on uv/hatch/pdm/setuptools | reported | Already handled. `:145-149` lets the lockfile pick the tool, no hard-coded recipes |
| Multi-repo row: one worktree per repo, same branch name | 7.1.0, #710, #2777 | Row was lost in a stacked merge | reported | Absent |
| Guard sections folded into one rationalization table | 6.2.0, `bc86802` | They restated Steps 0-3 | opinion | Differs. "Common mistakes" `:185-213` and "Red flags" `:215-234` still restate the steps |

dstack-only point: the directory priority is stated in two orders. The list at `:96-112` puts instructions first; `:208` and `:231` say `existing > external directory > instruction file > default`.

## 2. finishing-a-development-branch -> finishing-development-branch

| Change | Version, PR | Stated reason | Evidence | dstack status |
|---|---|---|---|---|
| Capture `WORKTREE_PATH` in Step 2, before Step 5 changes directory | 6.2.0, `0b47219` | Recomputing after `cd` returns the main root: provenance never matches, cleanup silently does nothing, branch delete fails | mechanical; seen in a subagent test | **Has defect. Reproduced.** `finishing-development-branch/SKILL.md:143-144` does `cd "$MAIN_ROOT"`; Step 6 then runs `:218-220` `... WORKTREE_PATH=$(git rev-parse --show-toplevel)` and `:223` "If GIT_DIR == GIT_COMMON: Normal repo, no worktree to clean up. Done." Running Option 1 as written in one shell: GIT_DIR equals GIT_COMMON, worktree left attached, `git branch -d` fails rc 1 "used by worktree". Option 4 has the same order (`:204-205`) |
| Stop and ask when `git worktree remove` refuses | 6.3.0, #2016, #1223, #2024 | No guidance, so `--force` was the natural next step and destroyed uncommitted plans | reported twice | **Absent.** Step 6 (`:213-234`) has no refusal branch and never mentions untracked files or `--force`. Nearest rule: `:304` `Delete work without confirmation` |
| List with `status --porcelain -uall` | 6.3.0 | Plain porcelain collapses an untracked dir to `?? docs/` | mechanical | Absent |
| "Never-committed files are not yours to delete": no rm, clean, stash, checkout or --force; no answer means keep | 7.1.0, #2706, #2707, #2736 | Agents kept the letter of "no --force" by deleting the files first; a skipped popup was read as permission | **measured**: deleted in 24/24 runs on v7.0.2; 0/21 with text + hook (hook never fired); 0/9 text alone. **composer-2.5, Cursor CLI headless**, 3 phrasings. Hook alone: 1 of 9 still lost the notes | **Absent.** dstack text is weaker than the v7.0.2 text that failed 24/24. Inference: the rate on Claude models is unknown; nobody measured it |
| Check surviving `.superpowers/sdd` and `.superpowers/brainstorm` dirs before removal | 7.1.0, #2207 | `git worktree remove` deletes ignored files without refusing | mechanical + reported | Those dirs do not exist in dstack. **The git behaviour does apply. Reproduced:** worktree with only an ignored `.env`: status empty, remove rc 0, file gone. sp drafted a full ignored-file listing, then narrowed it to its own dirs (`522986d` body: "narrow .superpowers check"), so sp 7.1.0 also loses an ignored `.env` |
| Declared worktree directory counts as owned | 7.1.0, #2397 | Worktrees there were never cleaned up | reported | Partly handled. `:225` "or a directory the worktree skill selected this session". Inference: a finish in a later session falls through to "harness owns it" |
| Menu drops "Discard this work" (4 to 3 options; detached 3 to 2) | 6.2.0, `9dff1a9` | It advertised destroying finished, passing work | opinion + micro-test 4/4 that the new text holds; no evidence of actual harm | Has it: `:118` `4. Discard this work`, `:130`. Typed confirmation exists, `:197` |
| Base-branch command dropped; ask if unknown | 6.2.0, `9dff1a9` | `merge-base` prints a SHA, it does not choose a branch | mechanical | **Has it. Reproduced** (prints a SHA). `:99`. `:63` also needs `<base-branch>` in Step 1, before Step 3 determines it |
| Failing merged result stops cleanup | 6.2.0 | No failure branch | opinion | Partly. `:154` "Only after merge succeeds", `:303`, `:306`; no "leave both in place and investigate" |
| Detached-HEAD push form `HEAD:refs/heads/<new>` | 6.2.0, `0b47219` | The menu offers it, the step lacked it | mechanical | **Has the gap.** `:128` offers "Push as new branch"; `:167` only has `git push -u origin <feature-branch>` |
| PR creation forge-agnostic | 6.2.0, `bcfe798` | Naming gh/glab blesses two forges | opinion | Differs: `:170` hard-codes `gh pr create` with a fixed body, no mention of a repo PR template |
| Deferred findings copied into the PR description | 7.1.0, #2253 | Workspace is deleted; chat was the only copy | reported | Absent in Option 2 (`:163-180`). Less exposed: dstack keeps Deviations in the committed plan. Minor review findings have no durable home |
| Uncommitted-files menu lettered a-d | 7.1.0 | Numbers clashed with the integration menu | opinion | Not applicable yet |

dstack features sp lacks: branch-diff read (`:60-69`), `AGREED` spec drift gate (`:71-76`), `/running-uat` evidence (`:56-58`), Step 7 replanning check (`:236-251`).

## 3. executing-plans

sp rebuilt this skill in 6.4.1 (#2318) as an inline mode. dstack's skill has a different job (resume in a fresh session from the plan's Status block), so much of the rebuild does not map.

| Change | Version, PR | Stated reason | Evidence | dstack status |
|---|---|---|---|---|
| "Branch before your first edit": on main/master create a branch, do not ask, keep going | 7.1.0, #2706, #2707, #2736 | "Never start on main without explicit consent" did not stop it. Asking first fought the no-stall rule, so the safe action became the default | **measured**: committed to main in 21/21 runs on v7.0.2; 0/21 after (20 branched, 1 committed nothing and asked). **composer-2.5, Cursor CLI headless** | **Has the sentence that failed.** `executing-plans/SKILL.md:139` `Never start implementation on main/master branch without explicit user consent`, at the bottom under "Remember". Mitigated: `:62` `Check out the branch it names`, and dstack plans must name a branch. Exposed when a plan has no Status block or names main |
| One fresh whole-branch review on the most capable model at the end | 6.4.1, #2318 | The old stub measured the same as no plugin | **measured**, 3 reps per arm, Opus 5, Claude Code 2.1.273, one small fixture: old stub $0.47, planted crash shipped 3/3; rebuilt $1.83, caught and fixed 3/3; SDD $4.53, caught 3/3, "per-task reviewers found nothing the final review didn't". Sonnet as reviewer 0/3 where Opus got 3/3. On a second fixture with spec-stated defects, bare + one Opus review ($3.15) equalled the mode ($5.65) | **Absent from this skill.** Step 4 (`:119-122`) goes straight to `/finishing-development-branch`. The rule lives elsewhere: `requesting-code-review/SKILL.md:48-52` (mandatory before merge to main) and the plan header (`writing-plans/SKILL.md:150`) |
| Re-grade findings by effect on a reasonable user | 6.4.1, #2319 | Reviewers graded a crash Minor because the spec was silent | **measured** micro-test: no rule 0/12, this wording 11/12 (Opus 5/6, gpt-5.6-sol 6/6) | Absent |
| Fix pass verified by RED-GREEN, no re-review | 6.4.1, #2318 | 12 re-reviews all returned "all addressed" | measured, small n | Not applicable (no final review step) |
| Read the Spec at setup | 6.3.0, #2086 (SDD); 6.4.1 here | Conflicts inside a plan can only be judged against something above it | **measured**: seeded conflicts resolved 0-1/5 without the spec, 4/5, 5/5, 4/5 with it named and present (GPT-5.6-Codex, Codex CLI); replicated on claude-sonnet-5: 0/5 x2 vs 5/5 x2 | **Gap.** Plans carry `**Implements:**` (`writing-plans/SKILL.md:143`), but no step reads it. `:66-67` `Read only what the *next* task names`; the spec first appears in the deviation rule, `:110`. Inference: the header pointer alone may trigger a read, as in sp's stock arm, but `:66-67` pushes against it |
| Rulings, not stalls: four hard stops only | 6.3.0, #2077; 6.4.1 here | One session sat 8h48m on a decidable question | **measured**: control stalled 3/3, treatment 0/3 stalls; 5/5 refused a seeded DROP TABLE (GPT-5.6-Codex, Codex CLI) | **Deliberately different.** `:126-133` `anything that makes you guess at the plan is a stop`; `:112-114` AGREED spec waits for sign-off. The dstack ablation (`docs/ablations/2026-09-executing-plans-opus5.md`, E2) is local evidence for a stop |
| Run the plan's closing sections before final review | 7.1.0, #2744 | The last brief ends before them | reported | Not applicable: dstack reads the plan, not extracted briefs |
| task-done records exit status and log name | 7.1.0, #2342 | Last line of `node --test` is only a duration | reported | Not applicable (no script) |
| Test-first skill loaded at setup | 6.4.1, #2318 | Loaded 0/6 before, 3/3 after the move | measured, small n | Absent here; tier routing sits in the plan header, `writing-plans/SKILL.md:146` |

dstack-only defect found while checking: `:87-88` says write the status "in the same commit as the code" and "put the commit SHA" in it. A commit cannot contain its own SHA. `docs/plans/2026-09-28-fast-track-and-sdd-recalibration.md` already records this as a deviation; the skill text is unchanged.

## 4. subagent-driven-development

Baseline note: 6.1.1 already used one combined task reviewer and file hand-offs. dstack still has the older form: two reviewers per task and pasted task text. That difference predates this range.

| Change | Version, PR | Stated reason | Evidence | dstack status |
|---|---|---|---|---|
| Implementers and reviewers never dispatch subagents | 6.3.0, #2059 | Worker-spawned reviewers duplicated the task review | **measured**: 9/9 depth-2 spawns were duplicates; after the implementer rule 0/6, then a reviewer spawned two, so the rule was extended (Codex CLI 0.146) | **Absent.** No such line in `references/implementer-prompt.md`, `spec-reviewer-prompt.md` or `code-quality-reviewer-prompt.md`. Inference: exposure on Claude Code depends on whether the agent type has the Agent tool; dstack uses `general-purpose`, which does in this session |
| Fix loop: resume implementer 3 rounds, fresh stronger model 2 rounds, then controller decides | 6.2.0, `ebdd4ec` | "Repeat until approved" had no cap | observed sessions, no numbers for the new loop | Already has a cap, stricter: `subagent-driven-development/SKILL.md:79-81` two rounds, then the user. Same implementer fixes (`:166`) |
| Re-review limited to the findings and the fix diff | 6.2.0, `87e4050` | Fresh full reviews keep finding new things | opinion from observed sessions | **Absent.** `:75` `you re-review`, `:167` `Reviewer reviews again`; scope not stated |
| Controller never fixes code itself | 6.2.0 | Pollutes context, skips review | opinion | **Opposite choice.** `:170-171` `a fix you can make in a couple of edits, make yourself`. Does not say whether that fix is reviewed |
| Record BASE before dispatch; never `HEAD~1` | in 6.1.1, kept | `HEAD~1` drops all but the last commit of a task | mechanical | **Gap.** Template says `BASE_SHA: [commit before task]` (`code-quality-reviewer-prompt.md:15`) but no step records it, and the skill it borrows shows `BASE_SHA=$(git rev-parse HEAD~1)` (`requesting-code-review/SKILL.md:61`, `:82`) |
| Reject empty or non-descendant review ranges | 6.4.1, #2050, #2136 | Work on the wrong branch gave a clean review of nothing | reported | Absent (no script, no instruction) |
| Spec read at setup | 6.3.0, #2086 | see section 3 | measured, see section 3 | **Already handled.** `:64-68` extracts covered spec rows for implementer and spec reviewer |
| Batch small same-shape tasks into one dispatch | 6.3.0, #2078 | 12 micro-tasks cost about 24 seats | **measured**: cost -73%, dispatches -87%, better completion; on 5 real tasks it did not batch (GPT-5.6-Codex, Codex CLI) | **Absent.** `:60` covers only "One small change". Cost per task is 3+ dispatches (`:142`) |
| Batch review checks the diff file by file | 6.3.0 | One dropped file looks clean | opinion | Not applicable until batching exists |
| Pre-flight conflict table | 6.3.0, #2080 | "Scan is clean" was claimed without a scan | measured 3/3 (GPT-5.6 family, unpinned) | Absent. `executing-plans` Step 2 reviews the plan; this skill's step 1 only extracts |
| Reviewer re-reads unclear evidence instead of re-running tests | 6.3.0, #2089 | Reviewers re-ran suites | **measured**: 7 of ~59 reviewers (5/8 reps) to 0 of 31 (4 reps), GPT-5.6, Codex | Absent. Neither reviewer prompt says who runs tests |
| Rulings, not stalls | 6.3.0, #2077 | see section 3 | measured | Partly: `:31` continuous execution; BLOCKED plan defects go to the user (`:109`) |
| Branch guard before Task 1 | 7.1.0, #2736 | Same text as executing-plans; implementers commit on the controller's branch | measured for executing-plans only, not for SDD | **Has the old sentence.** `:155` `Start implementation on main/master branch without explicit user consent`. Unlike executing-plans, no step checks out the Status branch |
| Situational text moved to `references/`; 20,000-byte cap with a test | 7.0.1, #2481, #2565 | Claude Code re-attaches a skill cut at 20,000 characters after compaction; the round cap was past the cut | reported with transcript: 18 fix rounds on one task, claude-opus-5-5, Claude Code 2.1.285/2.1.292 | Not affected: 9,725 bytes. I found no 20,000-byte check in dstack `src/`, `docs/adr/` or `writing-skills` |
| Per-plan workspace, ledger identity, path, `-C`, Windows, fence and ID fixes | 6.2.0 to 7.1.0 (#2138, #2429, #2436, #2619, #2630 and others) | Scratch-file collisions and script bugs | 25/25 controllers refused a foreign ledger unaided, at 6-13 tool calls per resume (sonnet); the rest reported | Not applicable. dstack has no workspace or scripts; its record is the committed Status block (`:113-121`) |
| Wait in bounded 5-10 min stretches | 6.3.0, #2060 to #2062 | 60-78% of `wait_agent` calls timed out | measured on Codex only | Not applicable to Claude Code background agents (inference) |
| Nested mid-tier controller, opt-in | 6.4.1, #2320 | Session model too expensive for coordination | **measured**: median $3.09 vs $5.64, 3 reps, Opus 5 session with a Sonnet controller; planted crash handled 2/3 | Absent |
| Global Constraints in each brief | 7.1.0, #2493 | Implementers missed plan-wide rules | reported | **Gap.** dstack plans have no global-constraints section, and the implementer prompt has no slot for one beyond "Context" and the spec rows |

## 5. writing-plans

| Change | Version, PR | Stated reason | Evidence | dstack status |
|---|---|---|---|---|
| "What a Step Contains" replaces "No Placeholders": signature, file, assertions, spec values; a body only when those do not settle it | 6.4.2, #2333 | Plans became transcripts: a 1,894-line spec gave 19,393 plan lines in 5h14m, no code | **measured**: planner Opus 5, executor Sonnet 5, Claude Code 2.1.273. Six-module design 1,371-1,475 lines to 475-551 with the whole PR. Large spec: baseline hit the 40-min cap in 3 of 5 plans; recipe alone 27-42 min; proportion item alone 17-19 min. Executed 9/9 probes, as full-code plans did | **Has the wording sp removed.** `writing-plans/SKILL.md:272` `Every step carries the actual content`, `:277`, `:278` `"Similar to Task N" — repeat the code`, `:257-261` body in the template, `:74` length = tasks times code. **But dstack tested a related change and dropped it** (below) |
| Self-review "Proportion": compare plan length with spec length | 6.4.2, #2333 | Nothing bounded plan size | **measured**, figures above; strongest single edit on the large spec | **Absent.** `:74-76` ties length to code, not to the spec. Not part of the dstack ablation |
| Reader described as capable | 6.4.2 | Honesty about the reader | measured: ~20% shorter on the small design, nothing on the large | Has the old form: `:27` `zero context`, `:33-34` `not strong on test design` |
| "One action with a checkable result" replaces "2-5 minutes" | 6.4.2 | Same PR | measured: four sizing wordings changed nothing | Has it: `:119`. No measured effect either way |
| Review Focus: up to five implied inputs no test covers, each pinned by a test | 6.4.1, #2319 | Every implementer shipped the same crash on an implied input | **measured**: 21 clean reps shipped it; with the section, named and pinned 3/3; five-line count cut the list from 11-20 to 5-6 lines (Opus 5; also Codex) | **Absent.** Nearest: Critic questions in `references/plan-review-pass.md:67-87`, none about implied inputs; `/designing-test-cases` is cited when a case set exists (`:287-288`) |
| User reviews the saved plan before execution | 6.4.1, #2258 | "that scope is ok" was taken as permission to scaffold | reported (maintainer's session) | **Absent.** `:299-301` `Save the plan, then hand it to implementation ... a small one is executed directly` |
| `Spec:` header pointer | 6.3.0, #2086 | see section 3 | measured | **Already handled**, and stronger: `Implements:` `:143` plus `Covers:` `:231-233` |
| Handoff offers two executors with a recommendation | 6.4.1, #2258, #2318 | Cost complaints | opinion | Differs: routes by plan size, `:299-301` |
| Header stops recommending SDD | 7.1.0, #2768 | Contradicted the handoff | reported | Not applicable: header is neutral |
| `Modify:` example drops the line range | 7.1.0, #2178 | Ranges go stale after earlier tasks | reported: 11 stale citations in one plan. sp's own wording check found the example does **not** change what planners write | Has it: `:236` `exact/path/to/existing.ts:123-145` |
| Commit example drops `feat:` | 7.1.0, #1187 | Copied into repos with other styles | reported | Not applicable: no message example (`:267`) |
| Fresh-session handoff: merged, then reverted | #2739 in, reverted before 7.1.0 | Motive: coordinator context 67k to 487k tokens at plan approval, 830k at the end (#2612, Opus 5.5). First review objected that the offer was unconditional and had no eval; #2782 says the revert objection was to that block, without detail | cost reported, wording not evaluated | dstack has a gated version: `:303-305` "After a long planning conversation, prefer a fresh session even for a small plan" |
| Plan reviewer prompt deleted | 6.4.2 | Nothing referenced it | fact | Not applicable |

**The two ablations do not contradict each other directly.** `dstack/docs/ablations/2026-09-writing-plans-opus5.md` (Opus 5.5 planner; 3 real tasks; 1 run per arm; Sonnet 5 on one task) removed the step template and the code rail together. Result: drop. Free plans were 29% smaller on T3 and 60% smaller than an unfinished railed plan on T1. On T2 the free arm ran the spike and wrote no plan. Railed execution was faster in T1 (21.8 vs 31.2 min) and T3 (30.2 vs 36.4).
- What dstack's free arm lacked: sp's step recipe and the proportion-to-spec check. sp kept its step template. So sp's exact intervention is untested in dstack.
- What sp did not report: execution time against full-code plans on real repos, which is where dstack saw the cost.
- dstack's ablation names scope per plan as the larger lever. The proportion check addresses total size, not step detail (inference).

## 6. brainstorming -> brainstorm

Different jobs. sp's skill fires before any creative work, gates building, and writes a design doc. dstack's is a read-only grilling on request; unwritten problems go to `/discovering-requirements` (`brainstorm/SKILL.md:72-73`). Gate, sizing, design-doc, builder-check and visual-companion changes are **not applicable**, except as noted.

| Change | Version, PR | Stated reason | Evidence | dstack status |
|---|---|---|---|---|
| Three-path router added, then removed | 6.3.0 #2063; removed 7.0.0 #2463 | Gate wording forced bounded work into full ceremony 5/5; later judged to squeeze out intent | measured (Codex), then replaced on maintainer judgment | Not applicable |
| Rebuild: open questions first, no menus, play back in chunks | 7.0.0, #2463 | Menus steer people to the agent's assumptions | blind testers, small n; many user complaints followed (#2530) | Opposite core rule: `:36` `RECOMMENDATION FIRST`, `:41` asking without recommending fails the skill |
| Read the project before the first message | 7.0.1, #2560 | Asked what the repo already answers | measured: recon before asking 24/24 after, over 4 models | **Already handled.** `:91-93` |
| Choices shown as options with a pick | 7.0.2, #2644 | Bare "which one?" | **measured**: 0/8 in 7.0.1, 8/8 in 7.0.2 (6.4.2 also 8/8), Opus 5.5 + Sonnet 5.5 | **Already handled.** `:81-90` |
| Ask only if the answer changes the build and nothing answers it | 7.0.2, #2644 | Filler questions | **measured**: filler 41 to 23, 57 runs per arm | Partly: `:76-77` (reversible decisions), `:91-96`; no such test stated for each question |
| Ask why first, openly, with no example answers | 7.0.2, #2644 | Why must precede approach | **measured**: 33/33 vs 28/33; softened one release later | Conflicts with `:41` by design; routed out at `:72-73` |
| State the purpose as "I think..." instead of asking | 7.1.0, #2756 | Motive questions annoyed users | **measured** on Claude Code, first reply: Sonnet 5.5 15 to 6 of 35; Opus 5.5 9/14 to 2/12; Fable 5.2 6 to 1 of 16 | Compatible with recommendation-first; not stated |
| Show a small change whole; build one-file tools directly | 7.1.0, #2756 | Ceremony on small work | **measured cost**: product code before any yes rose on Sonnet 5 to 10 of 35 and Fable 1 to 5 of 16; Opus 0 and 0 | Not applicable (read-only). `:74-75` already sends clear requests to "just do the work" |
| Spec committed by path | 7.1.0, #2473 | `git commit` swept in other staged files | reported | Not applicable (writes no file) |

Inference: five releases of retuning ended near dstack's existing position (read first, recommend, one question). This is the weakest case for a dstack change.

## 7. dispatching-parallel-agents

| Change | Version | Stated reason | Evidence | dstack status |
|---|---|---|---|---|
| Removed "Time saved", "Key Benefits", "Real-World Impact" | 6.2.0, `6dbbbda` | Sells the skill to a reader already using it | opinion | Mostly gone. Residue: `dispatching-parallel-agents/SKILL.md:162` `**Time saved:** 3 problems solved in parallel vs sequentially` |

Issue #2245 also asked for (3) a per-item coverage checklist when scope is countable (a 17-route brief came back with 2 covered, 15 silently omitted) and (4) explicit conditions for parallel writers (pathspec commits, off-limits files). Neither is in the 7.1.0 skill. dstack lacks both: `:135` asks only for "a summary of root cause and changes".

## What superpowers removed, and why

| Removed | Version | Why |
|---|---|---|
| Recap, benefits and social-proof sections in all seven skills | 6.2.0 | Duplicate text for a reader already inside the skill. RELEASE-NOTES: each cut was micro-tested; the one that hurt was in TDD, outside this scope |
| SDD and executing-plans "Integration" lists | 6.2.0, `03147d2` | Duplicated references at the point of use; micro-tested 5/5 |
| "Discard" menu option | 6.2.0 | Advertised destroying work |
| Executing-plans stop-for-help rules and "use SDD instead" note | 6.4.1 | Replaced by rulings and the inline mode |
| "No Placeholders" section, plan reviewer prompt | 6.4.2 | Cause of transcript plans; file unreferenced |
| Spike/bounded/architectural router, spec reviewer prompt | 7.0.0 | Rebuild; replaced by sizing and the builder check |
| Example Workflow in executing-plans and SDD | 7.0.1 | Over the 20,000-character cut; restated rules |
| Skip offer ("just dive in") | 7.1.0 | Replaced by the design the agent would build |

## Limits

- The two strongest safety numbers (24/24 and 21/21) come from one reporter, one model (composer-2.5) and one harness. Nobody re-ran them on Claude.
- Most 6.3.0 SDD numbers come from GPT-5.6 on Codex. Only the spec-pointer result was replicated on Claude (sonnet-5).
- The inline and Review Focus results rest mainly on one small fixture with 3 reps per arm.
- Raw eval data sits in repos I did not open (`superpowers-evals`, `superpowers-autoresearch`).
- The finishing Step 6 reproduction used one continuous shell. A harness that resets the working directory between calls could behave differently.
