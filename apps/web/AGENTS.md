# AGENTS.md: Web

The React + Vite frontend. Also follow the root [AGENTS.md](../../AGENTS.md).

## Read before changing code

The `repo-web-*` rules in [.claude/rules](../../.claude/rules/index.md), and the web docs listed in the [web README](README.md#-documentation).

## Working agreements

- New features copy the golden sample in [architecture-code.md](docs/architecture-code.md#golden-sample-book-a-table).
- Never edit `src/shared/api/generated/`: it is generated from the API's `openapi.yaml` by `pnpm gen:api`.
