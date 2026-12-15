# prioritizing-work — changelog

- **0.3.3** — 2026-12-16: a line that ordered item E differently from the worked round is gone.

- **0.3.2** — 2026-12-16: `M > capacity` is FAIL whatever `Must%` says; `R` is printed only at E2 or better; both worked examples now obey R1, F1 and the Should/Could numbers.

- **0.3.1** — 2026-09-04: branch review 2026-09-04: the length rule no longer contradicts R7 — band rows are still quoted per number.

- **0.3.0** — 2026-09-04: the self-check is no longer a pre-output ritual (ADR-0031 rule 7): S7–S9 are the gates that withhold a round, every other alarm is reported with its remedy; the "read every run" instruction for the evidence rules is stated once, in Stage 3.

- **0.2.1** — 2026-09-04: the shouted opening banner is one plain sentence; the reasons that follow it are unchanged (ADR-0031 register sweep).
- **0.2.0** — 2026-09-04: deliverable length calibrated (ADR-0031 rule 5): Opus 5 writes longer files than the task needs; one sentence scoped to the written document, never to progress text.
- **0.1.3** — 2026-09-04: version history moved from the body to this file (ADR-0031 §3); no body semantics changed.

- **0.1.2** — ADR-0030 sweep + panel review (2026-08-14): red-flag table open;
  self-contained refs; economy.
- **0.1.0** — Initial. The catalog assigned MoSCoW labels in
  `/discovering-requirements` Stage 6 with no criteria for deciding which
  label a requirement earns, and ranked nothing across items: no
  mechanism compared feature A to feature B. Observed costs were a
  priority table withdrawn for circular reasoning, a roadmap whose item
  order silently changed scope, and a programme whose load-bearing
  assumption was falsified only after the dependent work was built —
  which is why Stage 2 runs before any scoring. Calibration is
  `deterministic-dominant` (ADR-0025): the rails are the value, and R7
  makes a skipped reference read detectable. Effort is person-days, not
  Intercom's person-months, which collapse almost every item to `0.5` at
  this scale; the departure is stated so a model does not "correct" it
  back. A `scripts/` scorer was deferred — the arithmetic is four
  multiplications, and cheap models fail on fabricated inputs, which no
  script detects. Revisit if a round produces an arithmetic error rather
  than an evidence error.
