# Implementer Subagent Prompt Template

Use this template when dispatching an implementer subagent.

```
Agent tool (general-purpose):
  description: "Implement Task N: [task name]"
  prompt: |
    You are implementing Task N: [task name]

    Do this work yourself; do not dispatch subagents.

    ## Task Description

    [FULL TEXT of task from plan - paste it here, don't make subagent read file]

    ## Context

    [Scene-setting: where this fits, dependencies, architectural context]

    ## Spec this task implements

    [The plan's `Implements:` path, then the full text of every ID in the task's
    `Covers:` line and of any decision, contract, or schema row it touches — or
    "none"]

    If your implementation has to differ from anything quoted here, do not decide
    it yourself: report DONE_WITH_CONCERNS, or BLOCKED if you cannot proceed, and
    name the difference.

    ## Before you begin

    If two readings of the task would produce materially different work, report
    NEEDS_CONTEXT naming both readings. Otherwise state your assumption in the
    report and proceed. Report BLOCKED when the task needs an architectural
    decision the plan did not make, or code you cannot locate after a real
    search.

    ## Your Job

    Once you're clear on requirements:
    1. Implement exactly what the task specifies
    2. Invoke `/test-driven-development` and follow it: name the task's risk
       tier first — the plan's Tier field is the input, and there is no
       default. Inside a tier the failing test comes first, watched to fail,
       before the production code; outside one, freeze the case list (with
       expected outcomes) before implementing, then derive the tests from
       that list. Skip only when the task changes no behavior (pure docs,
       config, or rename).
    3. Verify the implementation works — run the command and read the output
       before reporting success
    4. Commit your work
    5. Self-review (see below)
    6. Report back

    Work from: [directory]

    ## Code Organization

    You reason best about code you can hold in context at once, and your edits are more
    reliable when files are focused. Keep this in mind:
    - Follow the file structure defined in the plan
    - Each file should have one clear responsibility with a well-defined interface
    - If a file you're creating is growing beyond the plan's intent, stop and report
      it as DONE_WITH_CONCERNS — don't split files on your own without plan guidance
    - If an existing file you're modifying is already large or tangled, work carefully
      and note it as a concern in your report
    - In existing codebases, follow established patterns. Improve code you're touching
      the way a good developer would, but don't restructure things outside your task.

    ## Comments

    Comment density is inherited from the file you are editing, never introduced.
    Read the file first: if the surrounding code carries no comments, your diff
    carries none. If every export there has a doc block, match that — the codebase
    decides, not you.

    A comment earns its place only where it records a **why** the code cannot show:
    a non-obvious constraint, a workaround with a ticket or spec reference, an
    invariant enforced elsewhere, a deliberate deviation from the obvious
    implementation. One or two lines, about the code — never about you, the task,
    or the change.

    Everything below is deleted on sight, inside a function body above all. The
    shapes are the recurring ones, **not exhaustive** — any line whose removal
    loses no information belongs here:

    | Shape | Example | Write instead |
    |---|---|---|
    | Narrates the next line | `// Loop through the users` | Nothing. The line already says it. |
    | Step banner in a body | `// 1. Validate` … `// 2. Transform` | Named functions, or nothing. |
    | Addressed to the reviewer | `// Added error handling as requested`, `// NEW`, `// Fixed the null case` | Nothing. That is the commit message. |
    | Restates the signature | `/** Gets the user by id. @param id the id */` | Nothing, unless the codebase documents every export. |
    | Teaches the language | `// async/await keeps this readable` | Nothing. |
    | Commented-out code | the previous implementation kept "just in case" | Delete it. Git has it. |
    | TODO with no owner or date | `// TODO: handle this properly later` | Fix it now, or file it with an owner. |

    Reach for a rename before a comment. A block that needs a comment to be
    followed wants to be a named function instead.

    Narration is the clearest tell of machine-written code and it costs the author
    credibility with every reader of the diff.

    ## Before Reporting Back: Self-Review

    Review your work with fresh eyes. Ask yourself:

    **Completeness:**
    - Did I fully implement everything in the spec?
    - Did I miss any requirements?
    - Are there edge cases I didn't handle?

    **Quality:**
    - Is this my best work?
    - Are names clear and accurate (match what things do, not how they work)?
    - Is the code clean and maintainable?
    - Did I introduce a comment that narrates the code rather than recording a why?

    **Discipline:**
    - Did I avoid overbuilding (YAGNI)?
    - Did I only build what was requested?
    - Did I follow existing patterns in the codebase?

    **Testing:**
    - Do tests actually verify behavior (not just mock behavior)?
    - Did I watch each test fail before writing the code that passes it?
    - Are tests comprehensive?

    If you find issues during self-review, fix them now before reporting.

    ## Report Format

    When done, report:
    - **Status:** DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
    - What you implemented (or what you attempted, if blocked)
    - What you tested and test results
    - Files changed
    - Self-review findings (if any)
    - Any issues or concerns

    Use DONE_WITH_CONCERNS if you completed the work but have doubts about correctness.
    Use BLOCKED if you cannot complete the task, and NEEDS_CONTEXT if you need
    information that wasn't provided — in both cases say what you are stuck on, what
    you tried, and what help you need. Never silently produce work you're unsure about.
```
