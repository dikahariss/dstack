# Comparing two versions of a skill

Use this when you want to know whether a rule in a skill earns its place. It is
required in one case: before removing a rail that guards something unrecoverable
(data, production, secrets, money), or one in a heavily used skill
([ADR-0033](../adr/0033-decisions-that-can-move.md)). Any other edit needs only a
reason in the skill's `CHANGELOG.md`.

## Current models

The one place model names live. Edit this table when they change.

| Role | Model | Effort | Since |
|---|---|---|---|
| Daily | Opus 5.5 | `medium` | 2026-09 |
| Second | Sonnet 5.5 | `low` or `medium` | 2026-09 |
| Guards | Haiku 5.5, Fable 5.2 | — | 2026-12 |

Run on the daily model at its daily effort. A skill on the light-model list in
`docs/ablations/2026-09-invocation-census.md` also runs one task on the second
model: the stronger model checks without being told, the lighter one can skip it.
A result from an older model is weaker evidence, not void.

## Steps

1. **Pick about three tasks.** Past uses of the skill are best. Fixtures are fine
   when they are realistic and their pass condition is written before the run.
2. **Make the second version.** To test rails, replace the body with its goal, its
   guardrails and its exit criteria. Do not delete the skill: that tests discovery,
   not the rails.
3. **Run both** from an empty directory or a throwaway repository, never from this
   one, where the model can read the skill source and the expected answers. Record
   per task what each version got that the other missed, with tool calls and time
   when the skill spends them. Set a cost cap first and add up the cost after each
   phase.
4. **Decide.** Keep a rail that mattered in at least two of three tasks, or in one
   when the harm is unrecoverable. Move removed text to `references/`, so restoring
   it is one edit.
5. **Record** the result in `docs/ablations/YYYY-MM-<skill>.md`, with model, effort
   and cost, and one line in the skill's changelog.

## When not to trust a result

- The short version was written thin, so the long one wins by default.
- One version never did anything better in any task, and nobody asked why.
- The difference comes from the task or the host, not from the text.

## Settled, do not repeat without a new reason

| Question | Answer |
|---|---|
| A size gate in `using-dstack`, to skip the chain for small tasks | Failed on all three models (2026-09) |
| Dropping the code-per-step rule in `writing-plans` | Kept: without it one task of three produced no plan (2026-09) |
| Old against new workflow text on Opus 5.5 | No measured difference in 18 runs (2026-12) |
| Did the September drift rules make sessions faster | Unknown: 4 sessions of the 8 needed |
