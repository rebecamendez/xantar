#!/usr/bin/env node
// Fails when a business rule or decision of docs/context/domain.md neither links to what enforces it nor says `(planned)`,
// says nothing about its tests (italic `([tests](...))`, `(enforced by the schema)`, `(no tests yet)` or `(planned)`), or links to a file of the repo that does not exist.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const DOC = 'docs/context/domain.md';
const SECTIONS = ['## Business rules', '## Decisions on the details'];
const lines = readFileSync(DOC, 'utf8').split('\n');

const items = [];
let inSection = false;
for (const line of lines) {
  if (line.startsWith('## ')) inSection = SECTIONS.includes(line.trim());
  else if (inSection && /^(\d+\.|-) \*\*/.test(line)) items.push(line);
}

const problems = items.flatMap((line) => {
  const name = /\*\*\[?([^\]*]+?)[.\]*]/.exec(line)?.[1] ?? line.slice(0, 40);
  const targets = [...line.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)]
    .map(([, target]) => target)
    .filter((target) => !/^[a-z]+:/.test(target));
  const broken = targets
    .filter((target) => !existsSync(resolve(dirname(DOC), target)))
    .map((target) => `${name}: the link ${target} points nowhere`);
  const planned = line.includes('(planned)');
  const unlinked = targets.length === 0 && !planned;
  const unproved =
    !planned &&
    !line.includes('([tests](') &&
    !line.includes('(enforced by the schema)') &&
    !line.includes('(no tests yet)');
  return [
    ...broken,
    ...(unlinked ? [`${name}: links to nothing and does not say (planned)`] : []),
    ...(unproved ? [`${name}: has no tests link, "(enforced by the schema)", "(no tests yet)" or "(planned)"`] : []),
  ];
});

if (items.length === 0) problems.push(`no rule found in ${DOC}: did its sections change?`);
if (problems.length > 0) {
  console.error(`${DOC} out of step with the code:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
  process.exit(1);
}
console.log(`Domain links OK: ${items.length} rules linked and proved or marked.`);
