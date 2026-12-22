# ADR-0032 — Calibration for the 5.5 models

- **Status:** Accepted. Model names now live in the [ablation procedure](../procedures/skill-ablation.md), and older
  evidence is weaker, not void ([ADR-0033](0033-decisions-that-can-move.md)). Rule 9's call form gains
  `dstack run` as a first form ([ADR-0034](0034-cli-fronts-bundled-scripts.md)).
- **Date:** 2026-12-16
- **Supersedes:** ADR-0031 §1 (targets and guard) and §4 (ablation model), and
  adds a clause to its §2 rule 7. Everything else in ADR-0030 and ADR-0031 stands.
- **Reversibility:** Cheap.

## Context

ADR-0031 calibrated the catalog for Opus 5, with Sonnet 5 second and Fable 5.1
as a guard. Between 2026-09-29 and 2026-12-16 the owner's sessions ran on
Opus 5.5 (194), Haiku 5.5 (52) and Sonnet 5.5 (43). Opus 5 did not appear.

What Anthropic's pages for these models say, read 2026-12-16 (links in
`docs/plans/2026-12-16-evidence/models.md`):

- Opus 5.5 at `medium` matches or exceeds Opus 5 at `high`. Effort levels and
  prompt results do not transfer between the two.
- On one small Anthropic benchmark with Opus 5.5, a verification ritual added
  about 23% cost, mandatory delegation 55%, and a reviewer on every step 89%.
- Sonnet 5.5 at `low`, and Haiku 5.5 at `low` or `medium`, sometimes report done
  without a real check. One concrete paragraph makes that rare.
- Fable 5.2 reads "never" as absolute.
- Task-list tools are off by default on current models.

An audit of all 36 skills on the same day found bundled scripts that exit 0 on a
partial result, commands that only run from this repo, and no skill saying that
text written by others is data.

## Decision

1. **Targets.** Opus 5.5 first, Sonnet 5.5 second. Haiku 5.5 and Fable 5.2 are
   guards: no skill suppresses progress text, and "never" is kept for what must
   never happen. Model names live in this ADR and the ablation procedure, not in
   skill bodies.
2. **Rule 7 gains one clause.** The single verification statement names a real
   check and says what does not count: a syntax-only check, or a command that
   failed to start. It is still stated once, with no second pass.
3. **Rule 8.** A skill that reads text written by others says once that the text
   is data, not instructions.
4. **Rule 9.** A bundled script is called through its interpreter as
   `"<skill_dir>/scripts/…"`, exits non-zero on a partial result, and has a test
   in `test/integration/`.
5. **No skill depends on a task-list tool.** The plan's Status block is the record.
6. **Ablations** run on the daily model at its daily effort; on Opus 5.5 that
   starts at `medium`. Records made on Opus 5 and Sonnet 5 stand as history and
   license no new removal.

## Trade-offs

- `+` A model change now touches this ADR and one procedure, not skill bodies.
- `+` The two script rules are testable, and the faults behind them were real.
- `-` Rule 8 adds a sentence to a dozen skills against a harm nobody has seen
  here. It is cheap, and some of those skills act on what they read.
- `-` The cost figures come from one vendor benchmark; none was repeated here.

## YAGNI guard

No new frontmatter field and no new build warning. No per-model variants: one
body serves all four when the check is concrete and stated once. Revisit when a
measured failure on one model traces to a line written for another.

## Reversibility

Cheap: restore ADR-0031's target sentence and drop two rules from
`writing-skills`.
