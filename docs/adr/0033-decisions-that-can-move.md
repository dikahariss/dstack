# ADR-0033 — Decisions that can move

- **Status:** Accepted
- **Date:** 2026-12-16
- **Replaces:** ADR-0030 §5–6 and ADR-0031 §5 as mandatory steps; ADR-0031 §3's
  bump on every commit and §6's "failed twice"; ADR-0032 §1 as the home of model
  names and §6's "license no new removal"; ADR-0016's hard failure on the
  declared budget; ADR-0009's hard failure on an unknown tool; ADR-0027 rule 4's
  forced split; ADR-0028's frozen DEFERRED list. Everything else stands.
- **Reversibility:** Cheap.

## Context

A review of every rule on 2026-12-16 found some that cost more than the mistake
they prevent, and some that nobody follows:

- The daily model changed twice in four months. Each change took an ADR, and
  each made every earlier measurement void.
- Changing a skill's calibration band took an ablation run plus owner approval,
  while in code the band switches one warning. Seven skills that failed their
  own band's test in August kept the label. Runs cost up to US$64, and the
  largest ones ended in "change nothing".
- "Accepted ADRs are never edited" was broken at least three times, each time to
  fix a status or a fact.
- A misspelled tool, or a body one token over its own budget, stopped the build,
  so budgets were raised to fit the text.
- Several DEFERRED triggers wait for a second contributor. There is one owner.

## Decision

1. **ADRs are edited in place** for facts, numbers, names, links and status, with
   a dated note when the meaning moves. Write a new ADR to reverse a decision, or
   to add a constraint that is hard to undo.
2. **A band change is an edit** with its reason in the skill's `CHANGELOG.md`.
   Measure first only before removing a rail that guards something unrecoverable
   (data, production, secrets, money) or that sits in a heavily used skill.
   Nothing is re-justified on a schedule; look again when a skill fails.
3. **Model names live in one table**, in `docs/procedures/skill-ablation.md`.
   Changing the daily model is an edit to that table. Evidence from an older
   model is weaker, not void. Realistic fixtures count as tasks.
4. **Limits warn.** An unknown tool and an exceeded budget are build warnings;
   `--strict` still turns them into a failure. `allowed-tools` is optional, as in
   the Agent Skills format.
5. **One version bump per merged change**, not per commit. A typo needs none.
6. **Three words is the target for a skill id.** Use a fourth when three are
   ambiguous. A word count never forces a split.
7. **DEFERRED is a memory, not a gate.** An owner request or a real workflow that
   fails is enough to build an item.
8. **A new field, type, band or shape rule** needs one real use and an edit to the
   spec.
9. **A counter-excuse** may be added after one observed failure.

## What stays strict

Each of these guards against harm that is hard to undo, or that happened here:
layer direction and the single wiring point; the output path allowlist and no
symlinks or `..` in bundled files; no delete during installs; the rejected
semantic + external + autonomous combination; no template engine and no LLM call
in the build; local-only telemetry; the safety rails in
`finishing-development-branch`, `using-git-worktrees`,
`guarding-destructive-commands` and `running-uat`; scripts that fail loudly; a
regression test for every bug fix; no force-push without a request; reporting
only what was observed.

## Trade-offs

- `+` A model change, a rename or a new field is an edit instead of a project.
- `-` A misspelled tool now reaches an install if nobody reads the warnings. Run
  `bun run build --strict` before a release.
- `-` A band can drift on opinion. Its reason is in the changelog, and rule 2
  still protects the rails that matter.

## YAGNI guard

If a loosened rule lets a real failure through, tighten that one rule and name the
failure here.
