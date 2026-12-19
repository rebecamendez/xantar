---
paths:
  - '.claude/skills/**'
---

# repo-skills

## Context

Rules load per repo, but skills from several projects share one namespace, which is why their prefix is not `repo-`.

## Rules

- [MUST] start the name of every skill with `xan-`, followed by the step it covers: `xan-create-ticket`, `xan-create-pr`. { repo-skills.prefix }
- [MUST] link every skill in the README's "AI workflow" section, and give it the `name` of its folder, so the README never lists a skill that is gone or misses a new one. Checked by `scripts/check-skills.mjs`. { repo-skills.listed-in-readme }
