# The acceptance sheet: the set, as a stakeholder reads it

A projection of the `human` and `e2e` rows of the case set. It adds no case and
no id: generate it from the set each time, never edit it on its own. A reader
who wants "TC-01" instead of the set's id gets the set's id; two schemes for
one set is how a sheet ends up reporting cases nobody froze.

A cell the set has nothing for reads `not in the set`: filling it is a change
to the set, made there, and the sheet is rendered again. The sheet is saved
beside the set unless the caller names a path.

Headings are written in the reader's language. Steps name what the user sees:
menus, buttons, field labels. No selector, status code or query.

| Column | From the set | Rule |
|---|---|---|
| Code | ID | unchanged |
| Feature / scenario | `S-n` and its title | one scenario is one actor sequence |
| Title | Action, in plain words | what the user achieves |
| Roles, in order | Roles | each step starts with the role in brackets |
| Preconditions | Preconditions | state the reader can check before starting |
| Example data | Data | literal values, the same as the set |
| Steps | Given / When | numbered, one action each |
| Expected on screen | Then | what is visible, where |
| Check | Control | what must not have changed, and where to look |
| Actual · Status · Notes | empty | filled by the tester, or from `verdict.json` |

Two variants, the same rows: **blank**, for a tester to fill and sign, and
**filled**, where Actual and Status come from one attempt's `verdict.json` and
the header names that attempt and build. A row with no result in that attempt
reads `NOT RUN`, never `PASS`.

The sheet ends with the sign-off block: accepted / accepted with notes /
rejected, name, role, date. The agent leaves it empty.

Length: one row per case. No summary page beyond the header and the counts.

```markdown
| Code | Scenario | Title | Roles | Preconditions | Example data | Steps | Expected on screen | Check | Actual | Status | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| TC-11 | S-2 Publish selected | Publish two of three drafts | Editor → Reviewer | Three drafts D1–D3 exist | D1, D2 selected | 1. [Editor] Open Drafts. 2. [Editor] Tick D1 and D2, press Publish. 3. [Reviewer] Open Published. | D1 and D2 are listed under Published | D3 is still under Drafts | | | |
```
