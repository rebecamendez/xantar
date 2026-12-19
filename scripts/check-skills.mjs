#!/usr/bin/env node
// Fails when the skills and the README's "AI workflow" section disagree: every skill folder is linked there, no link points to a skill that does not exist,
// and each skill's `name` is its folder's name (the one the README and the workflow call it by).
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const SKILLS = '.claude/skills';
const folders = readdirSync(SKILLS, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const linked = new Set(
  [...readFileSync('README.md', 'utf8').matchAll(/\]\(\.claude\/skills\/([^/)]+)\/SKILL\.md\)/g)].map(
    ([, name]) => name,
  ),
);

const problems = [
  ...folders
    .filter((name) => !linked.has(name))
    .map((name) => `${name}: not linked in the README "AI workflow" section`),
  ...[...linked]
    .filter((name) => !existsSync(`${SKILLS}/${name}/SKILL.md`))
    .map((name) => `${name}: linked in the README but it does not exist`),
  ...folders
    .filter((name) => existsSync(`${SKILLS}/${name}/SKILL.md`))
    .filter((name) => !new RegExp(`^name: ${name}$`, 'm').test(readFileSync(`${SKILLS}/${name}/SKILL.md`, 'utf8')))
    .map((name) => `${name}: the "name" in its front matter is not the name of its folder`),
];

if (problems.length > 0) {
  console.error(`Skills out of step with the README:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
  process.exit(1);
}
console.log(`Skills OK: ${folders.length} listed in the README.`);
