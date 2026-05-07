# SIMP — Skill Installer and Management Protocol

A CLI for sharing Claude Code / AI-agent **skills**. Skills authored by anyone
live in a shared **Registry** (committed to a repo), and teammates install
them into their local agent directory with one command.

## Why it exists

A "skill" is a directory that an AI agent (Claude Code, etc.) loads at runtime
— typically a `SKILL.md` plus any supporting files. Without SIMP, skills tend
to drift:

- Everyone writes their own in `~/.claude/skills/`, no one else benefits.
- Ad-hoc sharing leaves versions out of sync.
- There is no way to know whether your local copy is stale.

SIMP solves this by giving skills a versioned home in a repo, a lightweight
install/update flow, and tamper detection so you know when your local copy
has diverged from the Registry.

## Core concepts

| Concept          | Where it lives                                                  |
| ---------------- | --------------------------------------------------------------- |
| **Registry**     | `registry/` directory in this repo                              |
| **Install path** | `~/.claude/skills/` by default — configurable via `simp config` |
| **Manifest**     | `manifest.json` inside each Registry skill (name, version, …)   |

Every Registry skill has:

- a `manifest.json` — name, semver version, author, category, description, entrypoint
- an entrypoint file (usually `SKILL.md`)
- any additional files the skill needs

On install, SIMP copies the skill to your install path and writes a
`.skill-meta.json` recording the version and hashes, which powers
`simp list` status and `simp update` tamper detection.

## Installation

From the repo root:

```bash
pnpm install
pnpm link
```

This makes the `simp` command available globally. Verify:

```bash
simp --version
```

## Typical workflows

### Install a skill someone else published

```bash
simp list            # see what's available and your install status
simp install <name>  # or just `simp install` for interactive picker
```

### Author a new skill and share it

```bash
simp create          # interactive: name, author, category, description, invocability
# edit registry/<your-skill>/SKILL.md
git add registry/<your-skill> && git commit -m "feat(skills): add <your-skill>"
```

### Iterate on a skill you already own

```bash
simp edit <name>     # opens the Registry directory in $EDITOR
# ...make changes...
simp bump <name>             # patch bump (default)
simp bump <name> minor       # or: major, minor, patch
git commit -am "..."
```

### Pull teammates' latest versions

```bash
git pull
simp update          # syncs every installed skill to Registry's latest
```

`update` refuses to overwrite local modifications — if you've edited a skill
in your install path (detected via SHA-256 hashes in `.skill-meta.json`), SIMP
lists it and leaves it alone. To force an update, `simp uninstall <name>` then
`simp install <name>`.

### Onboard an ad-hoc skill into the Registry

If you wrote a skill directly in `~/.claude/skills/` before SIMP existed:

```bash
simp import          # picks from your install path, prompts for metadata
```

## Command reference

| Command             | Purpose                                                                |
| ------------------- | ---------------------------------------------------------------------- |
| `simp list`         | Show all Registry skills with install status                           |
| `simp show [name]`  | Display a skill's metadata and content                                 |
| `simp install [name]` | Install a skill from the Registry into your local agent directory    |
| `simp uninstall [name]` | Remove an installed skill from your local agent directory          |
| `simp update`       | Sync all installed skills with the latest Registry versions            |
| `simp create`       | Scaffold a new skill directory in the Registry                         |
| `simp edit [name]`  | Open a skill's Registry directory in your editor                       |
| `simp bump [name]`  | Increment a skill's semver version                                     |
| `simp delete [name]`| Delete a skill from the Registry (and uninstall locally if installed)  |
| `simp import`       | Copy an existing skill from your install path into the Registry       |
| `simp config`       | Show or change user config (see below)                                 |

Every command has detailed inline help:

```bash
simp <command> --help
```

## Configuration

User config lives at `~/.config/skill-manager/config.json` and is auto-created
on first use.

| Key           | Default                  | What it controls                                             |
| ------------- | ------------------------ | ------------------------------------------------------------ |
| `installPath` | `~/.claude/skills`       | Where `simp install` copies skills (your agent's skill dir)  |

Show or change:

```bash
simp config show
simp config set installPath /custom/path
```

### Registry location

SIMP resolves the Registry in this order:

1. `$SIMP_REGISTRY` environment variable (explicit override)
2. A `simp/registry/` directory found by walking up from `cwd`
3. The Registry inside the package's own install directory (fallback for globally-linked CLI)

If you run `simp` from inside a clone and it picks a different Registry than
expected, SIMP prints a warning at the top of every command.

## Requirements

- Node.js ≥ 18.20
- pnpm

## Development

```bash
pnpm test          # vitest
pnpm typecheck     # tsc --noEmit
pnpm dev -- list   # run the CLI straight from source via tsx
```
