# AGENTS.md

Restaurant reservations monorepo and reference project for template-generated boilerplate. Read [README.md](README.md) first.

## How this repo is organized for agents

Docs are layered: repo-wide at the root, app-specific inside each app. When you work inside an app, also read that app's `AGENTS.md`. See [ADR 0002](docs/adrs/0002-per-app-rules-docs-and-adrs.md).

Rules live in [.claude/rules/](.claude/rules/index.md): start at its index, which says where the format comes from, the precedence, and which file applies to which paths.

The workflow has skills in [.claude/skills/](.claude/skills), all named `xan-*`: start with [xan-workflow](.claude/skills/xan-workflow/SKILL.md), which says which step comes next. How they are named: [repo-skills](.claude/rules/repo-skills.md).

| App              | Agents file                              |
| ---------------- | ---------------------------------------- |
| API (`apps/api`) | [apps/api/AGENTS.md](apps/api/AGENTS.md) |
| Web (`apps/web`) | [apps/web/AGENTS.md](apps/web/AGENTS.md) |

## Read before changing anything

1. [README.md](README.md), in its reading order. Docs maps: [docs/index.md](docs/index.md) and [apps/api/docs/index.md](apps/api/docs/index.md).
2. [.claude/rules/index.md](.claude/rules/index.md) and the rules that apply to what you are changing.

## Working agreements

- Code, comments and docs in English.
- Before committing, run the checks in [CONTRIBUTING.md](CONTRIBUTING.md).
