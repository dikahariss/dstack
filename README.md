# dstack

dstack is a skill catalog renderer for Claude Code. It reads skill
definitions from disk, validates them, and writes the result in the
format Claude Code expects. The source skills follow the Agent Skills
format, so hosts like Codex and Gemini CLI load them directly without a
second renderer. It also runs the scripts those skills bundle
([ADR-0034](docs/adr/0034-cli-fronts-bundled-scripts.md)).

This project is a rewrite of [gstack](https://github.com/garrytan/gstack) for a single user and a
single render target (Claude Code). The goal is to keep today's solution
simple, and to organize the code so that future changes do not become
expensive. Compatible hosts consume the source catalog directly — see
[Installing the skills](#installing-the-skills).

## What "skill" means here

A skill is a reusable workflow that an AI host can discover from its
description or the user can invoke explicitly. Claude Code uses names such
as `/debugging`; Codex uses `$debugging`. Each skill is one directory under
`skills/<skill-id>/` containing:

- `SKILL.md` — required metadata, triggers, and workflow instructions.
- Optional `scripts/`, `references/`, `assets/`, or other bundled resources
  used by that workflow.

## What this project does

1. Reads every `skills/<skill-id>/SKILL.md` definition and its bundled files.
2. Validates each skill against the schema defined in
   [`docs/specs/skill-spec.md`](docs/specs/skill-spec.md).
3. Combines the prompt body with a small YAML header (called frontmatter)
   that Claude Code understands.
4. Writes the result to `.claude/skills/<skill-id>/SKILL.md`. Claude Code
   reads files from this directory at startup.

Codex and Gemini CLI deployment does not run this renderer. It links the
spec-compatible source directories under `skills/` into that host's user skill
directory.

## What this project does NOT do (and why)

The following features are deliberately not built:

- **Multiple renderer adapters**. Today the build pipeline only generates
  output for Claude Code. The code is structured so that a second renderer
  can be added if a host requires a genuinely different representation, but
  none is needed for Codex or Gemini CLI: both read the source `SKILL.md`
  directories directly. See
  [ADR-0029](docs/adr/0029-portable-source-consumption.md).

- **Template engine for prompts**. Skill prompts are plain Markdown.
  There are no template variables, no resolvers, no shared snippets
  injected automatically. Reason: gstack has a template engine; the cost
  of that engine appears in every skill, even skills that need nothing
  from it. See [ADR-0003](docs/adr/0003-skill-as-data.md) and
  [ADR-0004](docs/adr/0004-no-template-engine-v0.md).

- **Browser, Chrome extension, sidebar**. Skills that need a browser use one the
  host already drives. See [ADR-0007](docs/adr/0007-browse-separate-process.md).

- **Telemetry by default**. Nothing is logged unless the user sets the
  environment variable `DSTACK_TELEMETRY=local`. See
  [ADR-0006](docs/adr/0006-telemetry-opt-in.md).

## Why this rewrite exists

Three concrete problems appeared when using gstack on Ubuntu 24.04:

1. **Unwanted host directories**. Running `bun run build` in gstack
   creates ten output directories (`.opencode/`, `.kiro/`,
   `.openclaw/`, and others) even when the user only uses Claude Code.
   Every user pays this cost.
   See [ADR-0029](docs/adr/0029-portable-source-consumption.md).

2. **Large setup script**. The gstack install script `setup` is over a
   thousand lines of bash. It does many separate jobs in one file: building
   binaries, detecting hosts, creating symbolic links, and more. The
   file is hard to read and hard to extend.
   See [ADR-0005](docs/adr/0005-bun-runtime.md).

3. **Browser fails on Ubuntu 24.04**. The browse tool tries to start
   Chromium without the `--no-sandbox` flag. On Ubuntu 24.04, the
   default kernel setting blocks unprivileged user namespaces, so
   Chromium cannot create its sandbox and the process crashes. gstack
   does not detect this case.
   See [ADR-0008](docs/adr/0008-sandbox-detection-at-adapter.md).

These three problems are not bugs in gstack. They are design pressures
that appeared as gstack grew. dstack is what you write when you know
where the pressures will appear.

## Project status

The current version is in [`VERSION`](VERSION), the history in
[CHANGELOG.md](CHANGELOG.md), and each release has a git tag. The catalog lives
under `skills/`. [docs/README.md](docs/README.md) lists the documentation.

## How to run

This project uses [Bun](https://bun.sh/) (a JavaScript runtime and
package manager).

```bash
# Install dependencies
bun install

# Build all skills and install to ./.claude/skills/
bun run build

# Render one skill and print to standard output
bun run render debugging

# Scaffold a new skill (creates skills/<skill-id>/SKILL.md)
bun run new my-new-skill

# Validate every skill (no install); exit 1 if any skill fails
bun run validate

# List every skill with its version and size
bun run list

# Compare the installed versions with the source; exit 1 on a difference
bun run doctor

# Check that the TypeScript code is valid
bun run typecheck

# Run all tests
bun test
```

### Install the `dstack` command

The command is this checkout, linked onto `PATH`. It works the same on Ubuntu,
macOS and Windows; CI runs it on all three.

| System | Needs first |
|---|---|
| Ubuntu | Bun: `curl -fsSL https://bun.sh/install \| bash`. `python3` and `bash` are already there. |
| macOS | Bun, same line. `python3` comes with the Xcode command line tools: `xcode-select --install`. |
| Windows | Bun: `powershell -c "irm bun.sh/install.ps1 \| iex"`. Python 3 from python.org. Git for Windows, for the three `.sh` scripts. |

```bash
git clone https://github.com/dikahariss/dstack.git && cd dstack
bun install && bun link      # dstack is now on PATH; bun unlink removes it
```

`git pull` updates the command; nothing is copied.

```bash
dstack build                         # render every skill into ./.claude/skills/
dstack list                          # every skill with version, tokens, tools
dstack run                           # every script a skill bundles
dstack run <skill> <script> --help   # the arguments of one of them
dstack run managing-version version.sh show
dstack measure --help                # counts from local Claude Code transcripts
dstack --help
```

`dstack build` writes to `.claude/skills/` in the current directory. It replaces
and removes only skills dstack rendered; your own stay.

`dstack run` finds the interpreter for the script: `python3` or `python` for
`.py`, and `bash` for `.sh` (on Windows, the one from Git for Windows). It passes
arguments, output and exit code through unchanged, and runs the script from this
checkout in the directory you are in.

`dstack measure` reads `projects/` under every `~/.claude*` directory, or under
the config directories you name. It prints counts and sizes, never prompt or
response text, and sends nothing anywhere. A `--rows` file names each session's
project folder and branch: keep it out of a repository.

To let Claude Code run scripts without asking, allow one skill at a time, for
example `Bash(dstack run learning-from-sessions:*)`. A rule for all of
`dstack run` also allows the scripts that bill, such as `brave_search.py`.

Exit codes of dstack's own commands: 0 success, 1 a run-time error or a failed
check, 2 wrong usage. `dstack run` returns the script's exit code; its own
failures are 126 (no such script) and 127 (no interpreter for it on `PATH`).

## Installing the skills

### Codex and Gemini CLI

Both read the source skills directly. Run this from the repository root. It adds
one symlink per skill and never replaces an existing one:

```bash
for SKILLS_DIR in "${CODEX_HOME:-$HOME/.codex}/skills" "$HOME/.gemini/skills"; do
  mkdir -p "$SKILLS_DIR"
  for source_dir in "$(pwd)"/skills/*; do
    [ -f "$source_dir/SKILL.md" ] || continue
    target="$SKILLS_DIR/$(basename "$source_dir")"
    if [ -e "$target" ] || [ -L "$target" ]; then echo "skip existing: $target"; continue; fi
    ln -s "$source_dir" "$target"
  done
done
```

A `git pull` is then enough to update them. Keep the repository at the same path,
because moving it breaks the links, and start a new session to see a change. To
check that the host sees them:

```bash
codex debug prompt-input "verify dstack skills" | rg --fixed-strings 'using-dstack'
gemini skills list | rg --fixed-strings 'using-dstack'
```

Reading the format is not translating the content. A skill that names a
Claude-only tool (`Agent`, `Skill`, `AskUserQuestion`) or a `.claude/` path stays
limited on another host.

To uninstall, remove only the links that point into this checkout:

```bash
for target in "${CODEX_HOME:-$HOME/.codex}/skills"/* "$HOME/.gemini/skills"/*; do
  [ -L "$target" ] || continue
  case "$(readlink "$target")" in "$(pwd)"/skills/*) unlink "$target" ;; esac
done
```

### Antigravity CLI

It keeps its own copy of the source skills, so copy again after each change:

```bash
mkdir -p ~/.gemini/antigravity-cli/skills
for s in skills/*/; do
  rsync -a --exclude='__pycache__' "$s" ~/.gemini/antigravity-cli/skills/"$(basename "$s")"/
done
```

### Claude config dirs (incl. alternate model setups)

`bun run build` renders every skill to `./.claude/skills/` (the per-project
install). To make the skills available in a user Claude config dir — the default
`~/.claude` and alternate model setups such as `~/.claude-zai` (Z.ai / GLM),
`~/.claude-helium`, and `~/.claude-kimi` (Moonshot Kimi) — copy each rendered
skill into that dir's
`skills/` folder:

```bash
bun run build                                   # render to ./.claude/skills/

# Install/update every dstack skill into each config dir you use
for DIR in ~/.claude ~/.claude-zai ~/.claude-helium ~/.claude-kimi; do
  [ -d "$DIR" ] || continue                      # skip a config dir you don't have
  mkdir -p "$DIR/skills"                          # ensure skills/ exists on first install
  for s in .claude/skills/*/; do
    id=$(basename "$s")
    rsync -a --exclude='__pycache__' "$s" "$DIR/skills/$id/"
  done
done
```

The copy is **additive on purpose** — no `rm -rf`, no `rsync --delete`. A skill
folder in a config dir can accumulate files the repo does not have: run output,
scratch work, a `work/` directory a skill wrote. Wiping the folder to "get a
clean copy" destroys that silently. Renamed and deleted skills leave an orphan
folder instead, which you remove deliberately (below) after looking at it.

This updates and adds every dstack skill in each dir and leaves your other
(non-dstack) skills untouched. When a skill is **deleted or renamed** in the
repo, deal with its orphan folder in two steps — **look first, then remove**:

```bash
# 1. List what the orphan holds. Anything the repo does not ship is yours.
for DIR in ~/.claude ~/.claude-zai ~/.claude-helium ~/.claude-kimi; do
  find "$DIR/skills/<old-id>" -type f 2>/dev/null
done

# 2. On a RENAME, move that payload into the new folder before deleting.
#    (A real case: pdf-to-rag-markdown/work/ held converted documents.)
for DIR in ~/.claude ~/.claude-zai ~/.claude-helium ~/.claude-kimi; do
  [ -d "$DIR/skills/<old-id>/work" ] && rsync -a "$DIR/skills/<old-id>/work" "$DIR/skills/<new-id>/"
done

# 3. Only now remove the orphan.
for DIR in ~/.claude ~/.claude-zai ~/.claude-helium ~/.claude-kimi; do rm -rf "$DIR/skills/<old-id>"; done
```

> `dstack build --global` installs to `~/.claude/skills/dstack/` instead; the
> manual copy above targets the flat `~/.claude/skills/<id>/` layout and the
> alternate config dirs, which `--global` does not reach.

### claude.ai (web)

An uploaded skill is a copy that never re-reads this repository, so a changed
skill is stale there until someone uploads it again. Packaging, choosing what
changed, and the rule that updates go one skill per upload are in
[`docs/procedures/claude-web-skill-sync.md`](docs/procedures/claude-web-skill-sync.md).

## Configuration (optional)

dstack runs with defaults and needs no configuration. Two variables are
optional. Copy `.env.example` to `.env` and uncomment the one you want. Bun loads `.env` automatically on every
command. `.env` is gitignored so any local secrets you add later stay
local.

| Variable | What it does |
|---|---|
| `DSTACK_LOG=debug` | Print one structured line per telemetry event to stderr. Off by default. Takes precedence over `DSTACK_TELEMETRY=local`. |
| `DSTACK_TELEMETRY=local` | Enable local-only JSONL telemetry to `~/.dstack/telemetry/events.jsonl`. Off by default. See [ADR-0006](docs/adr/0006-telemetry-opt-in.md). |

## Directory layout

```
dstack/
├── AGENTS.md          # Codex instructions (loaded automatically)
├── CLAUDE.md          # Agent instructions (read first if you are an AI)
├── CONTEXT.md         # Domain language glossary (for AI agents)
├── VERSION            # Current dstack version
├── CHANGELOG.md       # Release notes
├── .env.example       # Template for optional env vars (copy to .env)
├── docs/              # Start at docs/README.md
├── src/               # TypeScript source code
│   ├── domain/        # Core types, no input/output operations
│   ├── application/   # Use cases that orchestrate the domain
│   ├── adapters/      # Code that talks to filesystem, Claude Code, CLI
│   └── observability/ # Telemetry (logging to file, opt-in only)
├── skills/            # Skill definitions — the product
└── test/              # Tests (unit, contract, integration)
```

## License

Apache-2.0. See [LICENSE](LICENSE).
