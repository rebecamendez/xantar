---
paths:
  - '.claude/skills/**'
---

# repo-skills

## Context

Rules load per repo, but skills from several projects share one namespace, which is why their prefix is not `repo-`.

## Rules

- [MUST] start the name of every skill with `xan-`, followed by the step it covers: `xan-create-ticket`, `xan-create-pr`. { repo-skills.prefix }
