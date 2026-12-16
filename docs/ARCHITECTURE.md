# Architecture

This document describes how dstack is organized. dstack uses a layered
design also known as "hexagonal" or "ports and adapters." The rules of
this design are described below.

## Terms used in this document

| Term | Definition |
|---|---|
| Layer | A group of code with a clear role. Layers depend on each other in one direction only. |
| Domain | The layer that holds core types and business rules. No file system, no network. |
| Application | The layer that contains use cases. A use case is one user-visible operation. |
| Adapter | Code that connects the application layer to outside systems (file system, network, Claude Code). |
| Port | An interface (a TypeScript `interface`) that the domain defines. Adapters implement ports. |
| Dependency direction | Which layer is allowed to import code from which other layer. |
| Entity | A domain type that has identity and may have invariants (rules that must always hold). |
| Value object | A domain type without identity. Equal-by-value. Immutable. |
| Aggregate | An entity plus the data it owns. Treated as one unit. |
| Use case | One operation a user runs. Example: "build all skills." |
| Frontmatter | The YAML block at the top of a Markdown file, between `---` fences. |
| Wiring | The code that creates concrete adapter instances and passes them to use cases. Wiring lives in `src/adapters/cli/main.ts`. |

## Layers and dependency direction

dstack has four layers. Each layer is a group of folders under `src/`.
The arrow shows what each layer is allowed to depend on.

```
+--------------------------------------------------------------+
|  Driving adapters (input)                                    |
|    src/adapters/cli/main.ts — the command-line entrypoint    |
|    (Future: HTTP server, MCP server)                         |
+----------------------+---------------------------------------+
                       | depends on
                       v
+--------------------------------------------------------------+
|  Application layer (use cases)                               |
|    src/application/BuildCatalog.ts                           |
|    src/application/BuildSkill.ts                             |
|    src/application/InstallSkills.ts                          |
|    src/application/ListCatalog.ts                            |
|    src/application/ValidateCatalog.ts                        |
|                                                              |
|  Each use case is one class. The class receives ports        |
|  through its constructor. The class has no file system       |
|  calls, no network calls, no process spawning.               |
+----------------------+---------------------------------------+
                       | depends on
                       v
+--------------------------------------------------------------+
|  Domain layer (entities, value objects, ports)               |
|    src/domain/skill/Skill.ts                                 |
|    src/domain/skill/SkillSpec.ts                             |
|    src/domain/skill/SkillId.ts                               |
|    src/domain/host/Host.ts                                   |
|    src/domain/render/RenderContext.ts                        |
|    src/domain/render/RenderResult.ts                         |
|                                                              |
|  Ports defined here:                                         |
|    SkillRepository, HostRenderer, Installer                  |
|    (Telemetry lives in src/observability/)                   |
|                                                              |
|  No imports outside this layer except standard types         |
|  (string, Date, URL, Map, etc.). No fs, no fetch.            |
+----------------------^---------------------------------------+
                       | implemented by
                       |
+--------------------------------------------------------------+
|  Driven adapters (output)                                    |
|    src/adapters/fs/FileSkillRepository.ts                    |
|    src/adapters/fs/FsInstaller.ts                            |
|    src/adapters/claude-code/ClaudeCodeRenderer.ts            |
|    src/observability/FileTelemetry.ts                        |
|    src/observability/ConsoleTelemetry.ts                     |
|    src/observability/NoopTelemetry.ts                        |
+--------------------------------------------------------------+
```

The rule is: **arrows point inward, toward the domain.** The domain layer
does not know that adapters exist. The application layer only knows
ports (interfaces). Concrete adapter classes are created at one point
in the code, called `main.ts` (the wiring point).

## Domain types in detail

```
                    Skill (aggregate)
                    -----------------
                    + spec: SkillSpec
                    + prompt: string


SkillSpec (value object)        Host (entity)
-----------------------         -------------
+ id: SkillId                   + name: HostName
+ version: string               + outputRoot: string (file path)
+ description: string           + tools: ToolRegistry
+ tools: string[]
+ contextBudgetTokens: number
+ triggers: string[]
+ includes: string[]


RenderContext (input to renderer)        produces       RenderResult (output)
---------------------------------       ---------->     ----------------------
+ host: Host                                            + path: string
+ skill: Skill                                          + content: string
+ tokenBudget: number                                   + tokenCount: number
+ now: Date                                             + warnings: Warning[]
```

- `Skill` is the aggregate: a complete skill in memory, ready to render.
- `SkillSpec` is the parsed, validated `SKILL.md` frontmatter.
- `Host` is the target AI agent that will consume the rendered skill.
  Currently only one Host exists: `claude-code`.
- `RenderContext` is the input to the renderer. It includes the current
  date so that rendering is fully deterministic — the same input always
  produces the same output.
- `RenderResult` is the output. It does not perform any file write. The
  Installer adapter does that.

## Ports

A port is a TypeScript `interface`. The domain defines ports. Adapters
implement them. Each port has one clear job.

| Port | Defined in | Implementations today |
|---|---|---|
| `SkillRepository` | `src/domain/skill/ports.ts` | `FileSkillRepository` |
| `HostRenderer` | `src/domain/host/ports.ts` | `ClaudeCodeRenderer` |
| `Installer` | `src/domain/host/ports.ts` | `FsInstaller` |
| `Telemetry` | `src/observability/Telemetry.ts` | `NoopTelemetry`, `FileTelemetry`, `ConsoleTelemetry` |

Add a port when a second implementation or a test needs it. Until then,
inline the call. See [ADR-0001](adr/0001-hexagonal-layered.md).

## Use cases (application layer)

Each use case is one class. The constructor takes its required ports.
The class has one public method named `execute`.

```typescript
class BuildSkill {
  constructor(
    private readonly skills: SkillRepository,
    private readonly renderer: HostRenderer,
    private readonly telemetry: Telemetry,
  ) {}

  async execute(input: { skillId: SkillId; host: Host; now: Date }):
      Promise<RenderedSkill> {
    // Load the skill from the repository.
    // Reject unsafe type combinations.
    // Call the renderer.
    // Warn about unknown tools.
    // Return the result with the bundled files.
  }
}
```

This pattern keeps two things explicit:

1. Which ports each use case needs (the constructor lists them).
2. What information the operation takes as input (the method parameter).

Tests run use cases with the real adapters on fixture folders. No Claude
Code installation is needed.

## Specifications

The contracts of dstack live in four specification documents under
`docs/specs/`. Each spec covers one bounded concern.

| Specification | Scope |
|---|---|
| [specs/skill-spec.md](specs/skill-spec.md) | The input format. What a skill is on disk: directory layout, `SKILL.md` schema and body rules, validation. |
| [specs/host-spec.md](specs/host-spec.md) | The target. What defines an AI host: tool registry, frontmatter contract, output root, how to add a host. |
| [specs/render-spec.md](specs/render-spec.md) | The transform. How a skill becomes output for a host: the five-step pipeline, errors, warnings, determinism guarantee. |
| [specs/install-spec.md](specs/install-spec.md) | The output. How rendered output reaches disk: atomic write, idempotency, orphan removal, path policy. |

These four specs map to the four domain concerns of dstack. Read them
in the order above to understand the full pipeline:

```
skill-spec      host-spec       render-spec     install-spec
  (input)   ->   (target)   ->  (transform)  ->  (output)
```

## Code taxonomy reference

For decisions at the function and file level — function vs class,
inline vs constant, helper extraction, error handling, comments,
imports — see [code-taxonomy.md](code-taxonomy.md). That document
captures the project's defaults and the exceptions ADR-0001,
ADR-0006, and ADR-0011 justify.

## Skill taxonomy reference

When deciding **how** to design a new skill (not just **what** it does),
read [skill-taxonomy.md](skill-taxonomy.md). That document describes:

- Four computation types: Deterministic, Open-ended Semantic, Hybrid,
  Schema-constrained Semantic.
- Six independent design axes: knowledge source, temporal pattern,
  coordination, statefulness, agency level, side-effect profile.

The taxonomy is a reference for design thinking. Its computation type is
represented by `metadata.dstack.type`, side effects and agency by their own
fields; the other axes remain design guidance.


## Cross-cutting concerns

Three concerns appear in many parts of the code. Each is handled in one
specific place.

### Observability

The domain emits typed events (for example,
`{ kind: 'skill_rendered', skillId: '...', tokenCount: 1234 }`). The
`Telemetry` port receives these events. The default implementation is
`NoopTelemetry`, which discards every event. Setting the environment
variable `DSTACK_TELEMETRY=local` switches to `FileTelemetry`, which
appends events to `~/.dstack/telemetry/events.jsonl`. See
[ADR-0006](adr/0006-telemetry-opt-in.md).

### Security

Adapters that touch the file system check paths against an allowed list.
See `src/adapters/fs/paths.ts` and
the function `assertAllowed`.

### Versioning

Each `SKILL.md` carries `metadata.dstack.version`. The renderer copies this
into the output frontmatter, and `dstack doctor` compares the two. The catalog
as a whole is versioned by `VERSION` and a git tag.

### LLM integration

The body of `SKILL.md` is plain Markdown. The renderer does not substitute
variables, call an LLM at render time, or inject hidden instructions. The
output file is the body with host-specific frontmatter, plus included snippets
and an output-schema table when the skill declares them.

## ADR index

See [adr/README.md](adr/README.md).

## Testing strategy (summary)

Three test tiers:

1. **Unit tests.** Cover domain types and single adapters, fixtures included.
   No network. 
2. **Contract tests.** Every adapter that implements a port must pass
   the same shared test suite for that port. This catches differences
   between two implementations of the same port.
3. **Integration tests.** One full use case wired with real adapters,
   running against a temporary directory. Slowest tier; still under 2
   seconds.

LLM-judge evaluations (where a separate LLM scores the output of a skill)
are not part of `bun test`. See [DEFERRED.md](DEFERRED.md) D3.
